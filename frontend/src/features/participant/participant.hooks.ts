import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { toast } from 'sonner';

import {
  participantApi,
} from '../../api/participant.api';

import {
  QUERY_KEYS,
} from '../../constants/query-keys';

import {
  getErrorMessage,
} from '../../utils/api-error';

import type {
  JoinSessionRequest,
  JoinSessionResponse,
  ParticipantSessionState,
} from '../../types/participant.types';

// JOIN LIVE SESSION

export function useJoinSession() {
  const queryClient = useQueryClient();

  return useMutation<
    JoinSessionResponse,
    Error,
    JoinSessionRequest
  >({
    mutationFn: (data) =>
      participantApi.joinSession(data),

    retry: false,

    onSuccess: (response) => {
      const sessionState: ParticipantSessionState = {
        participantId: response.participantId,

        joinedAt: response.joinedAt,

        session: response.session,

        activePolls: response.activePolls,

        closedPolls: response.closedPolls,
      };

      // Store the complete participant session
      // state in the React Query cache.

      queryClient.setQueryData(
        QUERY_KEYS.sessions.state(
          response.session.id,
        ),
        sessionState,
      );

      toast.success(
        response.message ||
          'Session joined successfully.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

// GET PARTICIPANT SESSION STATE

export function useParticipantSession(
  sessionId: string,
  enabled = true,
) {
  return useQuery<ParticipantSessionState>({
    queryKey:
      QUERY_KEYS.sessions.state(sessionId),

    queryFn: () =>
      participantApi.getSessionState(sessionId),

    enabled:
      enabled && Boolean(sessionId),

    staleTime: 0,

    gcTime: 5 * 60 * 1000,

    refetchOnMount: 'always',

    refetchOnWindowFocus: false,

    refetchOnReconnect: true,

    // Real-time updates are handled
    // through WebSocket events.

    refetchInterval: false,
  });
}