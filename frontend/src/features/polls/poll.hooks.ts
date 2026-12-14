import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';

import type {
  QueryClient,
} from '@tanstack/react-query';

import { toast } from 'sonner';

import { pollApi } from '../../api/poll.api';

import {
  QUERY_KEYS,
} from '../../constants/query-keys';

import {
  getErrorMessage,
} from '../../utils/api-error';

import type {
  Poll,
  PollFilters,
  CreatePollRequest,
  UpdatePollRequest,
} from '../../types/poll.types';

// Dedicated host poll detail cache.

export const POLL_DETAIL_KEYS = {
  detail: (pollId: string) =>
    ['polls', 'detail', pollId] as const,
};

// Refresh relevant session and poll data.

function invalidatePollData(
  queryClient: QueryClient,
  sessionId: string,
) {
  void queryClient.invalidateQueries({
    queryKey: QUERY_KEYS.polls.all,
  });

  void queryClient.invalidateQueries({
    queryKey:
      QUERY_KEYS.sessions.state(
        sessionId,
      ),
  });
}

// List polls.

export function usePolls(
  sessionId: string,
  filters: PollFilters = {},
) {
  return useQuery({
    queryKey: QUERY_KEYS.polls.list(
      sessionId,
      { ...filters },
    ),

    queryFn: () =>
      pollApi.getPolls(
        sessionId,
        filters,
      ),

    enabled: Boolean(sessionId),

    placeholderData: keepPreviousData,
  });
}

// Retrieve single poll.

export function usePoll(
  pollId: string,
) {
  return useQuery({
    queryKey:
      POLL_DETAIL_KEYS.detail(pollId),

    queryFn: () =>
      pollApi.getPoll(pollId),

    enabled: Boolean(pollId),
  });
}

// Create poll.

export function useCreatePoll(
  sessionId: string,
) {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (
      payload: CreatePollRequest,
    ) =>
      pollApi.createPoll(
        sessionId,
        payload,
      ),

    onSuccess: (poll) => {
      queryClient.setQueryData(
        POLL_DETAIL_KEYS.detail(
          poll.id,
        ),
        poll,
      );

      invalidatePollData(
        queryClient,
        sessionId,
      );

      toast.success(
        'Question created successfully.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

// Update poll.

export function useUpdatePoll(
  sessionId: string,
) {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: ({
      pollId,
      payload,
    }: {
      pollId: string;
      payload: UpdatePollRequest;
    }) =>
      pollApi.updatePoll(
        pollId,
        payload,
      ),

    onSuccess: (poll) => {
      queryClient.setQueryData(
        POLL_DETAIL_KEYS.detail(
          poll.id,
        ),
        poll,
      );

      invalidatePollData(
        queryClient,
        sessionId,
      );

      toast.success(
        'Question updated successfully.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

// Delete draft poll.

export function useDeletePoll(
  sessionId: string,
) {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (pollId: string) =>
      pollApi.deletePoll(pollId),

    onSuccess: (_, pollId) => {
      queryClient.removeQueries({
        queryKey:
          POLL_DETAIL_KEYS.detail(
            pollId,
          ),

        exact: true,
      });

      invalidatePollData(
        queryClient,
        sessionId,
      );

      toast.success(
        'Question deleted.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

// Open poll.

export function useOpenPoll(
  sessionId: string,
) {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (pollId: string) =>
      pollApi.openPoll(pollId),

    onSuccess: (poll: Poll) => {
      queryClient.setQueryData(
        POLL_DETAIL_KEYS.detail(
          poll.id,
        ),
        poll,
      );

      invalidatePollData(
        queryClient,
        sessionId,
      );

      toast.success(
        'Poll is now open!',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

// Close poll.

export function useClosePoll(
  sessionId: string,
) {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: (pollId: string) =>
      pollApi.closePoll(pollId),

    onSuccess: (poll: Poll) => {
      queryClient.setQueryData(
        POLL_DETAIL_KEYS.detail(
          poll.id,
        ),
        poll,
      );

      invalidatePollData(
        queryClient,
        sessionId,
      );

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.leaderboard.all,
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.analytics.all,
      });

      toast.success(
        'Poll closed successfully.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}