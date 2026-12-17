import {
  useEffect,
  useState,
} from 'react';

import { io } from 'socket.io-client';

import type {
  Socket,
} from 'socket.io-client';

import {
  useQueryClient,
} from '@tanstack/react-query';

import { env } from '../config/env';

import {
  useAuth,
} from './use-auth';

import {
  QUERY_KEYS,
} from '../constants/query-keys';

import {
  getAccessToken,
  AUTH_REFRESHED_EVENT,
} from '../utils/token-storage';

import {
  refreshAccessToken,
} from '../utils/refresh-manager';

import {
  getStoredSubmission,
  saveSubmission,
} from '../utils/submission-storage';

import type {
  ConnectionState,
  ServerToClientEvents,
  ClientToServerEvents,
  SessionRoomAcknowledgement,
  SessionLifecycleEvent,
  ResultsUpdatedEvent,
  LeaderboardUpdatedEvent,
  SubmissionProcessedEvent,
  SubmissionFailedEvent,
} from '../types/realtime.types';

import type {
  SubmissionStatusResponse,
} from '../types/submission.types';

export function useSessionRealtime(
  sessionId: string,
  enabled = true,
) {
  const queryClient =
    useQueryClient();

  const { user } = useAuth();

  const userId = user?.id;
  const role = user?.role;

  const [
    connectionState,
    setConnectionState,
  ] = useState<ConnectionState>(
    'DISCONNECTED',
  );

  const [
    connectionError,
    setConnectionError,
  ] = useState<string | null>(null);

  const [
    reconnectVersion,
    setReconnectVersion,
  ] = useState(0);

  useEffect(() => {
    if (
      !enabled ||
      !sessionId ||
      !userId ||
      !role
    ) {
      return;
    }

    let token = getAccessToken();

    let disposed = false;

    let authRenewalInProgress = false;

    let lifecycleTimer:
      ReturnType<typeof setTimeout> | null =
        null;

    const processedEvents =
      new Set<string>();

    // Socket.IO configuration

    const socket: Socket<
      ServerToClientEvents,
      ClientToServerEvents
    > = io(env.socketUrl, {
      autoConnect: false,

      transports: ['websocket'],

      auth: {
        token,
      },

      reconnection: true,

      reconnectionAttempts: Infinity,

      reconnectionDelay: 1000,

      reconnectionDelayMax: 5000,

      randomizationFactor: 0.5,

      timeout: 10000,
    });

    // Connection state management

    const updateConnection = (
      state: ConnectionState,
      error: string | null = null,
    ) => {
      if (disposed) {
        return;
      }

      setConnectionState(state);
      setConnectionError(error);
    };

    // Refresh current session state

    const refreshSessionState = () => {
      if (disposed) {
        return;
      }

      if (role === 'PARTICIPANT') {
        void queryClient.invalidateQueries({
          queryKey:
            QUERY_KEYS.sessions.state(
              sessionId,
            ),
        });
      }

      if (role === 'HOST') {
        void queryClient.invalidateQueries({
          queryKey:
            QUERY_KEYS.sessions.detail(
              sessionId,
            ),
        });

        void queryClient.invalidateQueries({
          queryKey:
            QUERY_KEYS.polls.all,
        });
      }
    };

    // Recover missed events after reconnect

    const refreshAfterReconnect = () => {
      if (disposed) {
        return;
      }

      refreshSessionState();

      if (role === 'PARTICIPANT') {
        void queryClient.invalidateQueries({
          queryKey:
            QUERY_KEYS.submissions.all,
        });
      }

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.polls.all,
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.leaderboard.all,
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.analytics.all,
      });
    };

    // Duplicate event protection

    const isNewEvent = (
      eventType: string,
      eventId: string,
    ): boolean => {
      const key =
        `${eventType}:${eventId}`;

      if (
        processedEvents.has(key)
      ) {
        return false;
      }

      processedEvents.add(key);

      // Prevent unlimited memory growth

      if (
        processedEvents.size > 1000
      ) {
        const oldest =
          processedEvents.values().next().value;

        if (oldest !== undefined) {
          processedEvents.delete(oldest);
        }
      }

      return true;
    };

    // Debounced lifecycle updates

    const handleLifecycle = (
      eventType: string,
      event: SessionLifecycleEvent,
    ) => {
      if (
        disposed ||
        event.sessionId !== sessionId ||
        !isNewEvent(
          eventType,
          event.eventId,
        )
      ) {
        return;
      }

      if (lifecycleTimer) {
        clearTimeout(lifecycleTimer);
      }

      lifecycleTimer = setTimeout(() => {
        lifecycleTimer = null;

        if (!disposed) {
          refreshSessionState();
        }
      }, 150);
    };

    // Connect and join session room

    const handleConnect = () => {
      updateConnection('CONNECTING');

      const connectionId = socket.id;

      socket.timeout(5000).emit(
        'session:join',
        { sessionId },
        (
          error: Error | null,
          acknowledgement:
            | SessionRoomAcknowledgement
            | undefined,
        ) => {
          if (
            disposed ||
            !socket.connected ||
            socket.id !== connectionId
          ) {
            return;
          }

          if (
            error ||
            acknowledgement?.success !== true
          ) {
            updateConnection(
              'ERROR',
              acknowledgement?.message ||
                'Unable to join the live session.',
            );

            return;
          }

          updateConnection(
            'CONNECTED',
          );

          refreshAfterReconnect();
        },
      );
    };

    // Disconnect handling

    const handleDisconnect = (
      reason: string,
    ) => {
      if (disposed) {
        return;
      }

      updateConnection(
        reason === 'io server disconnect'
          ? 'DISCONNECTED'
          : 'RECONNECTING',
      );
    };

    // Reconnect using the latest access token

    const handleTokenRefreshed = () => {
      if (disposed) {
        return;
      }

      const renewedToken =
        getAccessToken();

      if (!renewedToken) {
        return;
      }

      if (
        renewedToken === token &&
        (socket.connected || socket.active)
      ) {
        return;
      }

      socket.disconnect();

      token = renewedToken;

      socket.auth = {
        token: renewedToken,
      };

      updateConnection(
        'RECONNECTING',
      );

      socket.connect();
    };

    // Renew expired WebSocket authentication

    const handleAuthExpired = async () => {
      if (
        disposed ||
        authRenewalInProgress
      ) {
        return;
      }

      authRenewalInProgress = true;

      socket.disconnect();

      updateConnection(
        'RECONNECTING',
      );

      try {
        const currentToken =
          getAccessToken();

        // Another API request may have
        // already refreshed the access token.

        if (
          currentToken &&
          currentToken !== token
        ) {
          handleTokenRefreshed();

          return;
        }

        // Use the centralized single-flight
        // refresh manager.

        await refreshAccessToken();

        if (!disposed) {
          handleTokenRefreshed();
        }

      } catch {
        if (!disposed) {
          updateConnection(
            'ERROR',
            'Unable to renew live connection.',
          );
        }

      } finally {
        authRenewalInProgress = false;
      }
    };

    // Connection error handling

    const handleConnectError = () => {
      if (disposed) {
        return;
      }

      const currentToken =
        getAccessToken();

      if (!currentToken) {
        void handleAuthExpired();

        return;
      }

      if (currentToken !== token) {
        handleTokenRefreshed();

        return;
      }

      updateConnection(
        'ERROR',
        'Unable to connect to live updates.',
      );
    };

    // Automatic reconnection

    const handleReconnectAttempt = () => {
      if (disposed) {
        return;
      }

      updateConnection(
        'RECONNECTING',
      );

      const currentToken =
        getAccessToken();

      if (!currentToken) {
        void handleAuthExpired();

        return;
      }

      token = currentToken;

      socket.auth = {
        token: currentToken,
      };
    };

    // Session updated event

    const handleSessionUpdated = (
      event: SessionLifecycleEvent,
    ) => {
      handleLifecycle(
        'session:updated',
        event,
      );
    };

    // Poll opened event

    const handlePollOpened = (
      event: SessionLifecycleEvent,
    ) => {
      handleLifecycle(
        'poll:opened',
        event,
      );
    };

    // Poll closed event

    const handlePollClosed = (
      event: SessionLifecycleEvent,
    ) => {
      if (
        disposed ||
        event.sessionId !== sessionId
      ) {
        return;
      }

      handleLifecycle(
        'poll:closed',
        event,
      );

      if (event.pollId) {
        void queryClient.invalidateQueries({
          queryKey:
            QUERY_KEYS.polls.results(
              event.pollId,
            ),
        });
      }
    };

    // Session ended event

    const handleSessionEnded = (
      event: SessionLifecycleEvent,
    ) => {
      if (
        disposed ||
        event.sessionId !== sessionId
      ) {
        return;
      }

      handleLifecycle(
        'session:ended',
        event,
      );

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.leaderboard.all,
      });

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.analytics.all,
      });
    };

    // Live poll results updates

    const handleResultsUpdated = (
      event: ResultsUpdatedEvent,
    ) => {
      if (
        disposed ||
        event.sessionId !== sessionId ||
        !isNewEvent(
          'results:updated',
          event.eventId,
        )
      ) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.polls.results(
            event.pollId,
          ),
      });

      if (role === 'HOST') {
        void queryClient.invalidateQueries({
          queryKey:
            QUERY_KEYS.polls.analytics(
              event.pollId,
            ),
        });

        void queryClient.invalidateQueries({
          queryKey:
            QUERY_KEYS.analytics.all,
        });
      }
    };

    // Live leaderboard updates

    const handleLeaderboardUpdated = (
      event: LeaderboardUpdatedEvent,
    ) => {
      if (
        disposed ||
        event.sessionId !== sessionId ||
        !isNewEvent(
          'leaderboard:updated',
          event.eventId,
        )
      ) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey:
          QUERY_KEYS.leaderboard.all,
      });
    };

    // Successful submission processing

    const handleSubmissionProcessed = (
      event: SubmissionProcessedEvent,
    ) => {
      if (
        disposed ||
        role !== 'PARTICIPANT' ||
        event.sessionId !== sessionId
      ) {
        return;
      }

      const submission =
        getStoredSubmission(
          userId,
          event.pollId,
        );

      if (
        !submission ||
        submission.eventId !==
          event.eventId
      ) {
        return;
      }

      if (
        !isNewEvent(
          'submission:processed',
          event.eventId,
        )
      ) {
        return;
      }

      saveSubmission(userId, {
        ...submission,
        status: 'PROCESSED',
      });

      const key =
        QUERY_KEYS.submissions.status(
          submission.submissionId,
        );

      void queryClient.cancelQueries({
        queryKey: key,
        exact: true,
      });

      queryClient.setQueryData<
        SubmissionStatusResponse
      >(key, (previous) => ({
        ...previous,
        ...submission,
        status: 'PROCESSED',
        responseId: event.responseId,
        processedAt: event.processedAt,
        errorCode: null,
      }));
    };

    // Failed submission processing

    const handleSubmissionFailed = (
      event: SubmissionFailedEvent,
    ) => {
      if (
        disposed ||
        role !== 'PARTICIPANT' ||
        event.sessionId !== sessionId
      ) {
        return;
      }

      const submission =
        getStoredSubmission(
          userId,
          event.pollId,
        );

      if (
        !submission ||
        submission.eventId !==
          event.eventId ||
        submission.status === 'PROCESSED'
      ) {
        return;
      }

      if (
        !isNewEvent(
          'submission:failed',
          event.eventId,
        )
      ) {
        return;
      }

      saveSubmission(userId, {
        ...submission,
        status: 'FAILED',
      });

      const key =
        QUERY_KEYS.submissions.status(
          submission.submissionId,
        );

      void queryClient.cancelQueries({
        queryKey: key,
        exact: true,
      });

      queryClient.setQueryData<
        SubmissionStatusResponse
      >(key, (previous) => ({
        ...previous,
        ...submission,
        status: 'FAILED',
        errorCode: event.errorCode,
      }));
    };

    // Recover connection when network returns

    const handleNetworkOnline = () => {
      if (
        disposed ||
        socket.connected
      ) {
        return;
      }

      if (getAccessToken()) {
        handleTokenRefreshed();

      } else {
        void handleAuthExpired();
      }
    };

    // Register connection listeners

    socket.on(
      'connect',
      handleConnect,
    );

    socket.on(
      'disconnect',
      handleDisconnect,
    );

    socket.on(
      'connect_error',
      handleConnectError,
    );

    socket.io.on(
      'reconnect_attempt',
      handleReconnectAttempt,
    );

    // Register session lifecycle listeners

    socket.on(
      'session:updated',
      handleSessionUpdated,
    );

    socket.on(
      'poll:opened',
      handlePollOpened,
    );

    socket.on(
      'poll:closed',
      handlePollClosed,
    );

    socket.on(
      'session:ended',
      handleSessionEnded,
    );

    // Register results and leaderboard listeners

    socket.on(
      'results:updated',
      handleResultsUpdated,
    );

    socket.on(
      'leaderboard:updated',
      handleLeaderboardUpdated,
    );

    // Register submission listeners

    socket.on(
      'submission:processed',
      handleSubmissionProcessed,
    );

    socket.on(
      'submission:failed',
      handleSubmissionFailed,
    );

    // Register authentication listener

    socket.on(
      'auth:expired',
      handleAuthExpired,
    );

    // Listen for automatic JWT renewal

    window.addEventListener(
      AUTH_REFRESHED_EVENT,
      handleTokenRefreshed,
    );

    // Listen for network recovery

    window.addEventListener(
      'online',
      handleNetworkOnline,
    );

    // Establish WebSocket connection

    updateConnection(
      'CONNECTING',
    );

    if (token) {
      socket.connect();

    } else {
      void handleAuthExpired();
    }

    // Cleanup when component unmounts

    return () => {
      disposed = true;

      window.removeEventListener(
        AUTH_REFRESHED_EVENT,
        handleTokenRefreshed,
      );

      window.removeEventListener(
        'online',
        handleNetworkOnline,
      );

      if (lifecycleTimer) {
        clearTimeout(lifecycleTimer);

        lifecycleTimer = null;
      }

      if (socket.connected) {
        socket.emit(
          'session:leave',
          { sessionId },
        );
      }

      socket.removeAllListeners();

      socket.io.off(
        'reconnect_attempt',
        handleReconnectAttempt,
      );

      socket.disconnect();

      processedEvents.clear();
    };
  }, [
    sessionId,
    enabled,
    userId,
    role,
    queryClient,
    reconnectVersion,
  ]);

  // Public hook interface

  return {
    connectionState: enabled
      ? connectionState
      : 'DISCONNECTED' as const,

    connectionError: enabled
      ? connectionError
      : null,

    isConnected:
      enabled &&
      connectionState === 'CONNECTED',

    reconnect: () => {
      setReconnectVersion(
        (previous) => previous + 1,
      );
    },
  };
}