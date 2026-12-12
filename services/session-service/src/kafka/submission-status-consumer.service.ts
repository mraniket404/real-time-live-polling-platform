
import {
  Injectable,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { Kafka, Consumer } from 'kafkajs';
import { DataSource } from 'typeorm';
import { z } from 'zod';

import { getKafkaConfig } from '../config/kafka.config';
import { KAFKA_TOPICS } from './kafka-topics.constants';

const base = z.object({
  eventId: z.string().uuid(),
  eventType: z.literal('poll.response.status'),
  eventVersion: z.literal(1),
  originalEventId: z.string().uuid(),
  sessionId: z.string().uuid(),
  pollId: z.string().uuid(),
  participantId: z.string().uuid(),
  processedAt: z.string().datetime(),
});

const statusSchema = z.discriminatedUnion('status', [
  base.extend({
    status: z.literal('PROCESSED'),
    responseId: z.string().uuid(),
  }).strict(),

  base.extend({
    status: z.literal('FAILED'),
    errorCode: z.string(),
  }).strict(),
]);

@Injectable()
export class SubmissionStatusConsumerService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly consumer: Consumer;

  constructor(
    configService: ConfigService,
    private readonly dataSource: DataSource,
  ) {
    this.consumer = new Kafka(
      getKafkaConfig(configService),
    ).consumer({
      groupId: configService.getOrThrow<string>(
        'KAFKA_CONSUMER_GROUP_ID',
      ),
      allowAutoTopicCreation: false,
    });
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.consumer.connect();

    await this.consumer.subscribe({
      topic: KAFKA_TOPICS.RESPONSE_STATUS,
      fromBeginning: true,
    });

    await this.consumer.run({
      autoCommit: false,

      eachMessage: async ({
        topic,
        partition,
        message,
      }) => {
        const event = statusSchema.parse(
          JSON.parse(message.value?.toString() ?? ''),
        );

        await this.dataSource.query(
          `
          UPDATE session.submission_requests
          SET status = $1,
              updated_at = NOW()
          WHERE event_id = $2
            AND poll_id = $3
            AND participant_id = $4
            AND status <> 'PROCESSED'
          `,
          [
            event.status,
            event.originalEventId,
            event.pollId,
            event.participantId,
          ],
        );

        await this.consumer.commitOffsets([
          {
            topic,
            partition,
            offset: (
              BigInt(message.offset) + 1n
            ).toString(),
          },
        ]);
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.consumer.disconnect();
  }
}
