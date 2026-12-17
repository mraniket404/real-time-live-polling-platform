import axios from 'axios';

import type {
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios';

import { env } from '../config/env';

import {
  getAccessToken,
  getAuthSession,
  shouldRefreshAccessToken,
} from '../utils/token-storage';

import {
  refreshAccessToken,
} from '../utils/refresh-manager';

import {
  normalizeApiError,
} from '../utils/api-error';

interface RetryableRequestConfig
  extends InternalAxiosRequestConfig {
  _authRetry?: boolean;
}

function createApiClient(
  baseURL: string,
  requiresAuth = true,
  withCredentials = false,
): AxiosInstance {
  const client = axios.create({
    baseURL,

    timeout: env.apiTimeout,

    headers: {
      Accept: 'application/json',
    },

    withCredentials,
  });

  client.interceptors.request.use(
    async (
      config: InternalAxiosRequestConfig,
    ): Promise<InternalAxiosRequestConfig> => {
      if (!requiresAuth) {
        return config;
      }

      if (
        getAuthSession() &&
        shouldRefreshAccessToken()
      ) {
        try {
          await refreshAccessToken();

        } catch (error: unknown) {
          if (!getAccessToken()) {
            throw normalizeApiError(error);
          }
        }
      }

      const accessToken =
        getAccessToken();

      if (accessToken) {
        config.headers.set(
          'Authorization',
          `Bearer ${accessToken}`,
        );
      }

      return config;
    },
  );

  client.interceptors.response.use(
    (response) => response,

    async (error: unknown) => {
      if (
        requiresAuth &&
        axios.isAxiosError(error) &&
        error.response?.status === 401 &&
        error.config
      ) {
        const originalRequest =
          error.config as RetryableRequestConfig;

        const method =
          originalRequest.method?.toUpperCase();

        const canRetry =
          method === 'GET' ||
          method === 'HEAD' ||
          method === 'OPTIONS';

        if (
          !originalRequest._authRetry &&
          getAuthSession()
        ) {
          originalRequest._authRetry = true;

          try {
            const currentToken =
              getAccessToken();

            const requestToken =
              originalRequest.headers.get(
                'Authorization',
              );

            let renewedToken = currentToken;

            if (
              !currentToken ||
              requestToken ===
                `Bearer ${currentToken}`
            ) {
              const session =
                await refreshAccessToken();

              renewedToken =
                session.accessToken;
            }

            if (canRetry && renewedToken) {
              originalRequest.headers.set(
                'Authorization',
                `Bearer ${renewedToken}`,
              );

              return client(originalRequest);
            }

          } catch (refreshError: unknown) {
            return Promise.reject(
              normalizeApiError(refreshError),
            );
          }
        }
      }

      return Promise.reject(
        normalizeApiError(error),
      );
    },
  );

  return client;
}

export const publicAuthApiClient =
  createApiClient(
    env.authApiUrl,
    false,
    true,
  );

export const authApiClient =
  createApiClient(env.authApiUrl);

export const sessionApiClient =
  createApiClient(env.sessionApiUrl);

export const responseApiClient =
  createApiClient(env.responseApiUrl);