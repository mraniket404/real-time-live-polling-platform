
import { BaseEvent } from './base-event.interface';

import { ResponseSubmittedEvent } from './response-submitted.event';

export interface ResponseRetryEvent extends BaseEvent {
  readonly eventType: 'poll.response.retry';

  readonly eventVersion: 1;

  readonly originalEvent: ResponseSubmittedEvent;

  readonly retryAttempt: number;

  readonly errorCode: string;

  readonly failedAt: string;

  readonly nextRetryAt: string;
}
