import {
  useQuery,
  keepPreviousData,
} from '@tanstack/react-query';

import {
  analyticsApi,
} from '../../api/analytics.api';

import {
  QUERY_KEYS,
} from '../../constants/query-keys';

import type {
  AnalyticsFilters,
} from '../../types/analytics.types';

export function useSessionAnalytics(
  sessionId: string,
  filters: AnalyticsFilters = {},
  enabled = true,
) {
  const normalizedFilters = {
    ...filters,
    page: filters.page ?? 1,
    limit: filters.limit ?? 10,
    topLimit: filters.topLimit ?? 5,
  };

  return useQuery({
    queryKey:
      QUERY_KEYS.analytics.session(
        sessionId,
        normalizedFilters,
      ),

    queryFn: ({ signal }) =>
      analyticsApi.getSessionAnalytics(
        sessionId,
        normalizedFilters,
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

export function usePollAnalytics(
  pollId: string,
  enabled = true,
) {
  return useQuery({
    queryKey:
      QUERY_KEYS.polls.analytics(
        pollId,
      ),

    queryFn: ({ signal }) =>
      analyticsApi.getPollAnalytics(
        pollId,
        signal,
      ),

    enabled:
      Boolean(pollId) &&
      enabled,

    staleTime: 30_000,

    gcTime: 300_000,

    refetchOnWindowFocus: false,

    refetchOnReconnect: true,

    refetchInterval: false,
  });
}