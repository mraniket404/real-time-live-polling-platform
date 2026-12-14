import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';

import { toast } from 'sonner';

import { sessionApi } from '../../api/session.api';

import {
  QUERY_KEYS,
} from '../../constants/query-keys';

import {
  getErrorMessage,
} from '../../utils/api-error';

import type {
  SessionFilters,
  CreateSessionRequest,
  UpdateSessionRequest,
} from '../../types/session.types';

export function useSessions(
  filters: SessionFilters = {},
) {
  return useQuery({
    queryKey: QUERY_KEYS.sessions.list({
      ...filters,
    }),

    queryFn: () =>
      sessionApi.getSessions(filters),

    placeholderData: keepPreviousData,
  });
}

export function useSession(
  sessionId: string,
) {
  return useQuery({
    queryKey:
      QUERY_KEYS.sessions.detail(sessionId),

    queryFn: () =>
      sessionApi.getSession(sessionId),

    enabled: Boolean(sessionId),
  });
}

export function useCreateSession() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (
      payload: CreateSessionRequest,
    ) =>
      sessionApi.createSession(payload),

    onSuccess: (session) => {
      queryClient.setQueryData(
        QUERY_KEYS.sessions.detail(
          session.id,
        ),
        session,
      );

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.sessions.lists(),
      });

      toast.success(
        'Session created successfully.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

export function useUpdateSession() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: ({
      sessionId,
      payload,
    }: {
      sessionId: string;
      payload: UpdateSessionRequest;
    }) =>
      sessionApi.updateSession(
        sessionId,
        payload,
      ),

    onSuccess: (session) => {
      queryClient.setQueryData(
        QUERY_KEYS.sessions.detail(
          session.id,
        ),
        session,
      );

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.sessions.all,
      });

      toast.success(
        'Session updated successfully.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

export function useDeleteSession() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) =>
      sessionApi.deleteSession(sessionId),

    onSuccess: (_, sessionId) => {
      queryClient.removeQueries({
        queryKey:
          QUERY_KEYS.sessions.detail(
            sessionId,
          ),

        exact: true,
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.sessions.lists(),
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.polls.all,
      });

      toast.success('Session deleted.');
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

export function useStartSession() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) =>
      sessionApi.startSession(sessionId),

    onSuccess: (session) => {
      queryClient.setQueryData(
        QUERY_KEYS.sessions.detail(
          session.id,
        ),
        session,
      );

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.sessions.all,
      });

      toast.success(
        'Your session is now live!',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

export function useEndSession() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) =>
      sessionApi.endSession(sessionId),

    onSuccess: async (session) => {
      await queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.polls.all,
      });

      queryClient.setQueryData(
        QUERY_KEYS.sessions.detail(
          session.id,
        ),
        session,
      );

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.sessions.all,
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.leaderboard.all,
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.analytics.all,
      });

      toast.success(
        'Session ended successfully.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}