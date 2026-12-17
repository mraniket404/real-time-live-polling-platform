import axios from 'axios';

import { env } from '../config/env';

import type {
  RefreshResponse,
} from '../types/auth.types';

const refreshApiClient = axios.create({
  baseURL: env.authApiUrl,

  timeout: env.apiTimeout,

  withCredentials: true,

  headers: {
    Accept: 'application/json',
  },
});

export const refreshApi = {
  async refresh(): Promise<RefreshResponse> {
    const response =
      await refreshApiClient.post<RefreshResponse>(
        '/auth/refresh',
      );

    return response.data;
  },

  async logout(): Promise<void> {
    await refreshApiClient.post(
      '/auth/logout',
    );
  },
};