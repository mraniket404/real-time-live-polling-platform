import axios from 'axios';

import type {
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios';

import { env } from '../config/env';

import {
  getAccessToken,
  expireAuthSession,
} from '../utils/token-storage';

import {
  normalizeApiError,
} from '../utils/api-error';

function createApiClient(
  baseURL: string,
  requiresAuth = true,
): AxiosInstance {
  const client = axios.create({
    baseURL,
    timeout: env.apiTimeout,

    headers: {
      Accept: 'application/json',
    },

    withCredentials: false,
  });

  client.interceptors.request.use(
    (
      config: InternalAxiosRequestConfig,
    ): InternalAxiosRequestConfig => {
      if (requiresAuth) {
        const accessToken = getAccessToken();

        if (accessToken) {
          config.headers.set(
            'Authorization',
            `Bearer ${accessToken}`,
          );
        }
      }

      return config;
    },
  );

  client.interceptors.response.use(
    (response) => response,

    (error: unknown) => {
      if (
        requiresAuth &&
        axios.isAxiosError(error) &&
        error.response?.status === 401
      ) {
        const currentToken = getAccessToken();

        const requestToken =
          error.config?.headers.get('Authorization');

        if (
          currentToken &&
          requestToken === `Bearer ${currentToken}`
        ) {
          expireAuthSession();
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
  createApiClient(env.authApiUrl, false);

export const authApiClient =
  createApiClient(env.authApiUrl);

export const sessionApiClient =
  createApiClient(env.sessionApiUrl);

export const responseApiClient =
  createApiClient(env.responseApiUrl);