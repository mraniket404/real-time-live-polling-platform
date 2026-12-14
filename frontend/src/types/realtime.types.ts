export type ConnectionState =
  | 'CONNECTING'
  | 'CONNECTED'
  | 'RECONNECTING'
  | 'DISCONNECTED'
  | 'ERROR';

export interface SessionLifecycleEvent {
  eventId: string;
  sessionId: string;
  occurredAt: string;
  pollId?: string;
  status?: string;
}

export interface ResultsUpdatedEvent {
  eventId: string;
  sessionId: string;
  pollId: string;
  updatedAt: string;
}

export interface LeaderboardUpdatedEvent {
  eventId: string;
  sessionId: string;
  updatedAt: string;
}

export interface SubmissionProcessedEvent {
  eventId: string;
  sessionId: string;
  pollId: string;
  responseId: string;
  processedAt: string;
}

export interface SubmissionFailedEvent {
  eventId: string;
  sessionId: string;
  pollId: string;
  errorCode: string;
}

// Room request payload

export interface SessionRoomRequest {
  sessionId: string;
}

// Room acknowledgement

export interface SessionRoomAcknowledgement {
  success?: boolean;
  message?: string;
}

// Backend → Frontend events

export interface ServerToClientEvents {
  'session:updated': (
    event: SessionLifecycleEvent,
  ) => void;

  'poll:opened': (
    event: SessionLifecycleEvent,
  ) => void;

  'poll:closed': (
    event: SessionLifecycleEvent,
  ) => void;

  'session:ended': (
    event: SessionLifecycleEvent,
  ) => void;

  'results:updated': (
    event: ResultsUpdatedEvent,
  ) => void;

  'leaderboard:updated': (
    event: LeaderboardUpdatedEvent,
  ) => void;

  'submission:processed': (
    event: SubmissionProcessedEvent,
  ) => void;

  'submission:failed': (
    event: SubmissionFailedEvent,
  ) => void;

  'auth:expired': () => void;
}

// Frontend → Backend events

export interface ClientToServerEvents {
  'session:join': (
    payload: SessionRoomRequest,
    acknowledgement: (
      response: SessionRoomAcknowledgement,
    ) => void,
  ) => void;

  'session:leave': (
    payload: SessionRoomRequest,
    acknowledgement?: (
      response: SessionRoomAcknowledgement,
    ) => void,
  ) => void;
}