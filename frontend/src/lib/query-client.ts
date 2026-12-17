import {
  QueryClient,
} from '@tanstack/react-query';

import {
  ApiError,
} from '../utils/api-error';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,

      gcTime: 5 * 60 * 1000,

      refetchOnWindowFocus: false,

      refetchOnReconnect: true,

      refetchInterval: false,

      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          error.statusCode >= 400 &&
          error.statusCode < 500
        ) {
          return false;
        }

        return failureCount < 1;
      },

      retryDelay: 1000,
    },

    mutations: {
      retry: false,
    },
  },
});