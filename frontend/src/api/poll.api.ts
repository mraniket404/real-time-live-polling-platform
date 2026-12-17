import { sessionApiClient } from './api-client';

import type {
  PaginatedResponse,
} from '../types/api.types';

import type {
  Poll,
  PollFilters,
  CreatePollRequest,
  UpdatePollRequest,
} from '../types/poll.types';

export const pollApi = {
  async getPolls(
    sessionId: string,
    filters: PollFilters = {},
  ): Promise<PaginatedResponse<Poll>> {
    const response =
      await sessionApiClient.get<
        PaginatedResponse<Poll>
      >(`/sessions/${sessionId}/polls`, {
        params: {
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
          search:
            filters.search?.trim() ||
            undefined,
          type: filters.type,
          status: filters.status,
          isQuiz: filters.isQuiz,
        },
      });

    return response.data;
  },

  async getPoll(
    pollId: string,
  ): Promise<Poll> {
    const response =
      await sessionApiClient.get<Poll>(
        `/polls/${pollId}`,
      );

    return response.data;
  },

  async createPoll(
    sessionId: string,
    payload: CreatePollRequest,
  ): Promise<Poll> {
    const response =
      await sessionApiClient.post<Poll>(
        `/sessions/${sessionId}/polls`,
        payload,
      );

    return response.data;
  },

  async updatePoll(
    pollId: string,
    payload: UpdatePollRequest,
  ): Promise<Poll> {
    const response =
      await sessionApiClient.patch<Poll>(
        `/polls/${pollId}`,
        payload,
      );

    return response.data;
  },

  async deletePoll(
    pollId: string,
  ): Promise<void> {
    await sessionApiClient.delete(
      `/polls/${pollId}`,
    );
  },

  async openPoll(
    pollId: string,
  ): Promise<Poll> {
    const response =
      await sessionApiClient.post<Poll>(
        `/polls/${pollId}/open`,
      );

    return response.data;
  },

  async closePoll(
    pollId: string,
  ): Promise<Poll> {
    const response =
      await sessionApiClient.post<Poll>(
        `/polls/${pollId}/close`,
      );

    return response.data;
  },
};