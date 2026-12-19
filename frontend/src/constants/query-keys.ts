export const QUERY_KEYS = {
  auth: {
    all: ['auth'] as const,

    me: () => ['auth', 'me'] as const,
  },

  admin: {
    all: ['admin'] as const,
    statistics: () =>
      ['admin', 'user-statistics'] as const,
    users: (filters: object = {}) =>
      ['admin', 'users', filters] as const,
  },

  sessions: {
    all: ['sessions'] as const,

    lists: () =>
      ['sessions', 'list'] as const,

    list: (filters: object = {}) =>
      ['sessions', 'list', filters] as const,

    detail: (sessionId: string) =>
      ['sessions', 'detail', sessionId] as const,

    state: (sessionId: string) =>
      ['sessions', 'state', sessionId] as const,
  },

  polls: {
    all: ['polls'] as const,

    list: (
      sessionId: string,
      filters: object = {},
    ) =>
      [
        'polls',
        'list',
        sessionId,
        filters,
      ] as const,

    results: (pollId: string) =>
      ['polls', 'results', pollId] as const,

    analytics: (pollId: string) =>
      ['polls', 'analytics', pollId] as const,
  },

  leaderboard: {
    all: ['leaderboard'] as const,

    session: (sessionId: string) =>
      ['leaderboard', sessionId] as const,

    list: (
      sessionId: string,
      page = 1,
      limit = 10,
    ) =>
      [
        'leaderboard',
        sessionId,
        page,
        limit,
      ] as const,
  },

  analytics: {
    all: ['analytics'] as const,

    session: (
      sessionId: string,
      filters: object = {},
    ) =>
      [
        'analytics',
        'session',
        sessionId,
        filters,
      ] as const,
  },

  submissions: {
    all: ['submissions'] as const,

    status: (submissionId: string) =>
      [
        'submissions',
        'status',
        submissionId,
      ] as const,
  },
} as const;