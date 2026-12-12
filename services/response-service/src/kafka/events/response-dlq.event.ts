
import { BaseEvent } from './base-event.interface';

export interface ResponseDlqEvent extends BaseEvent {
  readonly eventType: 'poll.response.dlq';

  readonly eventVersion: 1;

  readonly originalEventId: string | null;

  readonly sourceTopic: string;

  readonly sourcePartition: number;

  readonly sourceOffset: string;

  readonly originalPayload: string | null;

  readonly retryAttempts: number;

  readonly errorCode: string;

  readonly failedAt: string;
}
