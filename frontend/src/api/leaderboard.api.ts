import {
  responseApiClient,
} from './api-client';

import type {
  LeaderboardResponse,
  LeaderboardFilters,
} from '../types/leaderboard.types';

export const leaderboardApi = {
  async getLeaderboard(
    sessionId: string,
    filters: LeaderboardFilters = {},
    signal?: AbortSignal,
  ): Promise<LeaderboardResponse> {
    const response =
      await responseApiClient.get<LeaderboardResponse>(
        `/sessions/${sessionId}/leaderboard`,
        {
          params: {
            page: filters.page ?? 1,
            limit: filters.limit ?? 10,
          },
          signal,
        },
      );

    return response.data;
  },
};