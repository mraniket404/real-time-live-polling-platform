import {
  sessionApiClient,
} from './api-client';

import type {
  SubmitAnswerRequest,
  SubmitAnswerResponse,
  SubmissionStatusResponse,
} from '../types/submission.types';

export const submissionApi = {
  async submitAnswer(
    pollId: string,
    payload: SubmitAnswerRequest,
  ): Promise<SubmitAnswerResponse> {
    const response =
      await sessionApiClient.post<
        SubmitAnswerResponse
      >(
        `/polls/${pollId}/responses`,
        payload,
      );

    return response.data;
  },

  async getSubmissionStatus(
    submissionId: string,
  ): Promise<SubmissionStatusResponse> {
    const response =
      await sessionApiClient.get<
        SubmissionStatusResponse
      >(
        `/submissions/${submissionId}/status`,
      );

    return response.data;
  },
};