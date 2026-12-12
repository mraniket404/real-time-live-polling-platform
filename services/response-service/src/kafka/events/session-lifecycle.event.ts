
import { BaseEvent } from './base-event.interface';

export type SessionLifecycleEvent = BaseEvent & {
  readonly eventVersion: 1;

  readonly sessionId: string;

  readonly occurredAt: string;
} & (
    | {
        readonly eventType:
          | 'session.started'
          | 'session.ended';
      }
    | {
        readonly eventType:
          | 'poll.opened'
          | 'poll.closed';

        readonly pollId: string;
      }
  );
