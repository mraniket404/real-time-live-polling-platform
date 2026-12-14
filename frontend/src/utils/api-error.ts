import axios from 'axios';

import type {
  ApiErrorResponse,
} from '../types/api.types';

export class ApiError extends Error {
  readonly statusCode: number;

  readonly errorCode?: string;

  readonly requestId?: string;

  readonly details: string[];

  constructor(
    message: string,
    statusCode: number,
    errorCode?: string,
    requestId?: string,
    details: string[] = [],
  ) {
    super(message);

    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.requestId = requestId;
    this.details = details;
  }
}

export function normalizeApiError(
  error: unknown,
): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (
      error.code === 'ECONNABORTED' ||
      error.code === 'ETIMEDOUT'
    ) {
      return new ApiError(
        'The request timed out. Please try again.',
        0,
        'REQUEST_TIMEOUT',
      );
    }

    if (!error.response) {
      return new ApiError(
        'Unable to connect to the server. Check your connection.',
        0,
        'NETWORK_ERROR',
      );
    }

    const { status, data } = error.response;

    const details = Array.isArray(data?.message)
      ? data.message.filter(
          (message): message is string =>
            typeof message === 'string',
        )
      : [];

    const message =
      details.length > 0
        ? details.join(', ')
        : typeof data?.message === 'string'
          ? data.message
          : 'Something went wrong. Please try again.';

    return new ApiError(
      status >= 500
        ? 'The server encountered an error. Please try again later.'
        : message,
      status,
      data?.errorCode,
      data?.requestId,
      details,
    );
  }

  return new ApiError(
    'An unexpected error occurred.',
    0,
    'UNKNOWN_ERROR',
  );
}

export function getErrorMessage(
  error: unknown,
): string {
  return normalizeApiError(error).message;
}