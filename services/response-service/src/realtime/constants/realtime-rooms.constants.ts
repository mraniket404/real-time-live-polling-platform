export const REALTIME_ROOMS = {
  session: (sessionId: string): string =>
    `session:${sessionId}`,

  host: (sessionId: string): string =>
    `host:${sessionId}`,

  user: (userId: string): string =>
    `user:${userId}`,
} as const;