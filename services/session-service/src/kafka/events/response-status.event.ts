
import { BaseEvent } from './base-event.interface';

export type ResponseStatusEvent = BaseEvent & {
  readonly eventType: 'poll.response.status';

  readonly eventVersion: 1;

  readonly originalEventId: string;

  readonly sessionId: string;

  readonly pollId: string;

  readonly participantId: string;

  readonly processedAt: string;
} & (
    | {
        readonly status: 'PROCESSED';

        readonly responseId: string;
      }
    | {
        readonly status: 'FAILED';

        readonly errorCode: string;
      }
  );
