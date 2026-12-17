import {
  useQuery,
} from '@tanstack/react-query';

import {
  resultsApi,
} from '../../api/results.api';

import {
  QUERY_KEYS,
} from '../../constants/query-keys';

export function usePollResults(
  pollId: string,
  enabled = true,
) {
  return useQuery({
    queryKey:
      QUERY_KEYS.polls.results(
        pollId,
      ),

    queryFn: ({ signal }) =>
      resultsApi.getPollResults(
        pollId,
        signal,
      ),

    enabled:
      enabled &&
      Boolean(pollId),

    staleTime: 30_000,

    gcTime: 300_000,

    refetchOnWindowFocus: false,

    refetchOnReconnect: true,

    refetchInterval: false,
  });
}