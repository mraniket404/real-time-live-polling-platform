import axios from 'axios';

import { refreshApi } from '../api/refresh.api';

import type {
  RefreshResponse,
} from '../types/auth.types';

import {
  saveAuthSession,
  expireAuthSession,
  notifyAuthRefreshed,
} from './token-storage';

const AUTH_LOCK_NAME =
  'livepoll.auth.refresh';

let refreshPromise:
  Promise<RefreshResponse> | null = null;

let authGeneration = 0;

let authTransition = false;

let operationQueue: Promise<unknown> =
  Promise.resolve();

function runExclusive<T>(
  operation: () => Promise<T>,
): Promise<T> {
  const result = operationQueue.then(() => {
    if ('locks' in navigator) {
      return navigator.locks.request(
        AUTH_LOCK_NAME,
        { mode: 'exclusive' },
        operation,
      );
    }

    return operation();
  });

  operationQueue = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
}

export async function runAuthTransition<T>(
  operation: () => Promise<T>,
): Promise<T> {
  if (authTransition) {
    throw new Error(
      'Authentication operation already in progress.',
    );
  }

  authTransition = true;

  authGeneration += 1;

  try {
    return await runExclusive(operation);

  } finally {
    authTransition = false;
  }
}

export function refreshAccessToken():
  Promise<RefreshResponse> {
  if (authTransition) {
    return Promise.reject(
      new Error(
        'Authentication transition in progress.',
      ),
    );
  }

  if (refreshPromise) {
    return refreshPromise;
  }

  const generation = authGeneration;

  refreshPromise = runExclusive(async () => {
    if (generation !== authGeneration) {
      throw new Error(
        'Refresh operation cancelled.',
      );
    }

    try {
      const response =
        await refreshApi.refresh();

      if (generation !== authGeneration) {
        throw new Error(
          'Refresh operation cancelled.',
        );
      }

      saveAuthSession(
        response.accessToken,
        response.expiresIn,
      );

      notifyAuthRefreshed();

      return response;

    } catch (error: unknown) {
      if (
        generation === authGeneration &&
        axios.isAxiosError(error) &&
        error.response?.status === 401
      ) {
        expireAuthSession();
      }

      throw error;
    }
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}