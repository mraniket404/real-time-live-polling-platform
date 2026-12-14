import {
  sessionApiClient,
} from './api-client';

import type {
  JoinSessionRequest,
  JoinSessionResponse,
  ParticipantSessionState,
} from '../types/participant.types';

export const participantApi = {
  async joinSession(
    payload: JoinSessionRequest,
  ): Promise<JoinSessionResponse> {
    const response =
      await sessionApiClient.post<
        JoinSessionResponse
      >(
        '/sessions/join',
        payload,
      );

    return response.data;
  },

  async getSessionState(
    sessionId: string,
  ): Promise<ParticipantSessionState> {
    const response =
      await sessionApiClient.get<
        ParticipantSessionState
      >(
        `/sessions/${sessionId}/state`,
      );

    return response.data;
  },
};