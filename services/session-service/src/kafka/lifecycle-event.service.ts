import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EntityManager } from 'typeorm';

import { KAFKA_TOPICS } from './kafka-topics.constants';
import { getSessionPartitionKey } from './kafka-partition-key.util';

type SessionEventType =
  | 'session.started'
  | 'session.ended';

type PollEventType =
  | 'poll.opened'
  | 'poll.closed';

interface LifecycleEvent {
  eventId: string;
  eventType: SessionEventType | PollEventType;
  eventVersion: 1;
  sessionId: string;
  occurredAt: string;
  pollId?: string;
}

@Injectable()
export class LifecycleEventService {
  async publishSessionEvent(
    manager: EntityManager,
    eventType: SessionEventType,
    sessionId: string,
  ): Promise<void> {
    await this.enqueue(manager, {
      eventId: randomUUID(),
      eventType,
      eventVersion: 1,
      sessionId,
      occurredAt: new Date().toISOString(),
    });
  }

  async publishPollEvent(
    manager: EntityManager,
    eventType: PollEventType,
    sessionId: string,
    pollId: string,
  ): Promise<void> {
    await this.enqueue(manager, {
      eventId: randomUUID(),
      eventType,
      eventVersion: 1,
      sessionId,
      pollId,
      occurredAt: new Date().toISOString(),
    });
  }

  private async enqueue(
    manager: EntityManager,
    event: LifecycleEvent,
  ): Promise<void> {
    if (!manager.queryRunner?.isTransactionActive) {
      throw new Error(
        'Lifecycle event requires an active transaction',
      );
    }

    await manager.query(
      `
      INSERT INTO session.outbox_events (
        id,
        topic,
        partition_key,
        payload,
        created_at
      )
      SELECT
        $1::uuid,
        $2::varchar,
        $3::varchar,
        $4::jsonb,
        GREATEST(
          clock_timestamp(),
          COALESCE(
            MAX(created_at) + INTERVAL '1 microsecond',
            clock_timestamp()
          )
        )
      FROM session.outbox_events
      WHERE topic = $2::varchar
        AND partition_key = $3::varchar
      `,
      [
        event.eventId,
        KAFKA_TOPICS.SESSION_LIFECYCLE,
        getSessionPartitionKey(event.sessionId),
        JSON.stringify(event),
      ],
    );
  }
}