export const REALTIME_EVENTS = {
  SESSION_JOIN: 'session:join',
  SESSION_LEAVE: 'session:leave',

  SESSION_UPDATED: 'session:updated',
  SESSION_ENDED: 'session:ended',

  POLL_OPENED: 'poll:opened',
  POLL_CLOSED: 'poll:closed',

  RESULTS_UPDATED: 'results:updated',
  LEADERBOARD_UPDATED: 'leaderboard:updated',

  SUBMISSION_PROCESSED: 'submission:processed',
  SUBMISSION_FAILED: 'submission:failed',

  AUTH_EXPIRED: 'auth:expired',
} as const;