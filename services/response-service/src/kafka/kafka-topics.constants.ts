
export const KAFKA_TOPICS = {
  RESPONSE_SUBMITTED: 'poll.response.submitted.v1',

  RESPONSE_RETRY: 'poll.response.retry.v1',

  RESPONSE_DLQ: 'poll.response.dlq.v1',

  SESSION_LIFECYCLE: 'session.lifecycle.v1',

  RESPONSE_STATUS: 'poll.response.status.v1',
} as const;

export type KafkaTopic =
  (typeof KAFKA_TOPICS)[keyof typeof KAFKA_TOPICS];
