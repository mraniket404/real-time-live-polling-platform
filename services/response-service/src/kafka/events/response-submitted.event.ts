
import { BaseEvent } from './base-event.interface';

export type ResponseSubmittedEvent = BaseEvent & {
  readonly eventType: 'poll.response.submitted';

  readonly eventVersion: 1;

  readonly sessionId: string;

  readonly pollId: string;

  readonly participantId: string;

  readonly submittedAt: string;
} & (
    | {
        readonly pollType: 'SINGLE_CHOICE';

        readonly answer: {
          readonly optionIds: readonly [string];
        };
      }
    | {
        readonly pollType: 'MULTIPLE_CHOICE';

        readonly answer: {
          readonly optionIds: readonly [
            string,
            ...string[],
          ];
        };
      }
    | {
        readonly pollType: 'RATING';

        readonly answer: {
          readonly ratingValue: number;
        };
      }
    | {
        readonly pollType: 'SHORT_TEXT';

        readonly answer: {
          readonly textAnswer: string;
        };
      }
  );
