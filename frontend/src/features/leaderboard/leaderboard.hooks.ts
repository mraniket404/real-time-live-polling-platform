import {
  useQuery,
  keepPreviousData,
} from '@tanstack/react-query';

import {
  leaderboardApi,
} from '../../api/leaderboard.api';

import {
  QUERY_KEYS,
} from '../../constants/query-keys';

export function useLeaderboard(
  sessionId: string,
  page = 1,
  limit = 10,
  enabled = true,
) {
  return useQuery({
    queryKey:
      QUERY_KEYS.leaderboard.list(
        sessionId,
        page,
        limit,
      ),

    queryFn: ({ signal }) =>
      leaderboardApi.getLeaderboard(
        sessionId,
        {
          page,
          limit,
        },
        signal,
      ),

    enabled:
      Boolean(sessionId) &&
      enabled,

    placeholderData:
      keepPreviousData,

    staleTime: 30_000,

    gcTime: 300_000,

    refetchOnWindowFocus: false,

    refetchOnReconnect: true,

    refetchInterval: false,
  });
}