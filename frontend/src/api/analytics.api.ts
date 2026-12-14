import {
  responseApiClient,
} from './api-client';

import type {
  AnalyticsFilters,
  SessionAnalytics,
  PollAnalytics,
} from '../types/analytics.types';

export const analyticsApi = {
  async getSessionAnalytics(
    sessionId: string,
    filters: AnalyticsFilters = {},
    signal?: AbortSignal,
  ): Promise<SessionAnalytics> {
    const response =
      await responseApiClient.get<SessionAnalytics>(
        `/sessions/${sessionId}/analytics`,
        {
          params: {
            ...filters,
            page: filters.page ?? 1,
            limit: filters.limit ?? 10,
            topLimit: filters.topLimit ?? 5,
          },
          signal,
        },
      );

    return response.data;
  },

  async getPollAnalytics(
    pollId: string,
    signal?: AbortSignal,
  ): Promise<PollAnalytics> {
    const response =
      await responseApiClient.get<PollAnalytics>(
        `/polls/${pollId}/analytics`,
        {
          signal,
        },
      );

    return response.data;
  },
};