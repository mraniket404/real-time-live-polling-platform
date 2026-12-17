import { sessionApiClient } from './api-client';

import type {
  Session,
  SessionFilters,
  CreateSessionRequest,
  UpdateSessionRequest,
} from '../types/session.types';

import type {
  PaginatedResponse,
} from '../types/api.types';

export const sessionApi = {
  async getSessions(
    filters: SessionFilters = {},
  ): Promise<PaginatedResponse<Session>> {
    const response = await sessionApiClient.get<
      PaginatedResponse<Session>
    >('/sessions', {
      params: {
        page: filters.page ?? 1,
        limit: filters.limit ?? 10,
        search: filters.search?.trim() || undefined,
        status: filters.status,
      },
    });

    return response.data;
  },

  async getSession(
    sessionId: string,
  ): Promise<Session> {
    const response =
      await sessionApiClient.get<Session>(
        `/sessions/${sessionId}`,
      );

    return response.data;
  },

  async createSession(
    payload: CreateSessionRequest,
  ): Promise<Session> {
    const response =
      await sessionApiClient.post<Session>(
        '/sessions',
        payload,
      );

    return response.data;
  },

  async updateSession(
    sessionId: string,
    payload: UpdateSessionRequest,
  ): Promise<Session> {
    const response =
      await sessionApiClient.patch<Session>(
        `/sessions/${sessionId}`,
        payload,
      );

    return response.data;
  },

  async deleteSession(
    sessionId: string,
  ): Promise<void> {
    await sessionApiClient.delete(
      `/sessions/${sessionId}`,
    );
  },

  async startSession(
    sessionId: string,
  ): Promise<Session> {
    const response =
      await sessionApiClient.post<Session>(
        `/sessions/${sessionId}/start`,
      );

    return response.data;
  },

  async endSession(
    sessionId: string,
  ): Promise<Session> {
    const response =
      await sessionApiClient.post<Session>(
        `/sessions/${sessionId}/end`,
      );

    return response.data;
  },
};