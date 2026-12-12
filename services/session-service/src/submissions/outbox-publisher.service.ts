import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import { KafkaProducerService } from '../kafka/kafka-producer.service';

import type {
  KafkaTopic,
} from '../kafka/kafka-topics.constants';

interface OutboxRow {
  id: string;
  topic: KafkaTopic;
  partition_key: string;
  payload: object;
  attempts: number;
}

@Injectable()
export class OutboxPublisherService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(
    OutboxPublisherService.name,
  );

  private timer?: ReturnType<typeof setInterval>;

  private activeRun?: Promise<void>;

  constructor(
    private readonly dataSource: DataSource,
    private readonly producer: KafkaProducerService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      if (this.activeRun) {
        return;
      }

      this.activeRun = this.publishPending()
        .catch(() => {
          this.logger.warn(
            'Outbox processing failed; will retry',
          );
        })
        .finally(() => {
          this.activeRun = undefined;
        });
    }, 500);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.timer) {
      clearInterval(this.timer);
    }

    await this.activeRun;
  }

  private async publishPending(): Promise<void> {
    for (let index = 0; index < 20; index++) {
      const found = await this.dataSource.transaction(
        async (manager) => {
          const rows = await manager.query<OutboxRow[]>(
            `
            SELECT
              id,
              topic,
              partition_key,
              payload,
              attempts
            FROM session.outbox_events AS candidate
            WHERE candidate.published_at IS NULL
              AND candidate.next_attempt_at <= NOW()
              AND NOT EXISTS (
                SELECT 1 FROM session.outbox_events AS earlier
                WHERE earlier.topic = candidate.topic
                  AND earlier.partition_key = candidate.partition_key
                  AND earlier.published_at IS NULL
                  AND (earlier.created_at, earlier.id) < (candidate.created_at, candidate.id)
              )
            ORDER BY candidate.created_at, candidate.id
            LIMIT 1
            FOR UPDATE SKIP LOCKED
            `,
          );

          const event = rows[0];

          if (!event) {
            return false;
          }

          try {
            await this.producer.publish(
              event.topic,
              event.partition_key,
              event.payload,
            );
          } catch {
            const delay = Math.min(
              60,
              2 ** Math.min(event.attempts, 6),
            );

            await manager.query(
              `
              UPDATE session.outbox_events
              SET
                attempts = attempts + 1,
                next_attempt_at =
                  NOW() + ($2::int * INTERVAL '1 second')
              WHERE id = $1
              `,
              [event.id, delay],
            );

            return true;
          }

          await manager.query(
            `
            UPDATE session.outbox_events
            SET published_at = NOW()
            WHERE id = $1
            `,
            [event.id],
          );

          await manager.query(
            `
            UPDATE session.submission_requests
            SET
              status = 'PUBLISHED',
              updated_at = NOW()
            WHERE event_id = $1
              AND status = 'QUEUED'
            `,
            [event.id],
          );

          return true;
        },
      );

      if (!found) {
        break;
      }
    }
  }
}
