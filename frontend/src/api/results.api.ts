import {
  responseApiClient,
} from './api-client';

import type {
  PollResults,
} from '../types/results.types';

export const resultsApi = {
  async getPollResults(
    pollId: string,
    signal?: AbortSignal,
  ): Promise<PollResults> {
    const response =
      await responseApiClient.get<PollResults>(
        `/polls/${pollId}/results`,
        {
          signal,
        },
      );

    return response.data;
  },
};