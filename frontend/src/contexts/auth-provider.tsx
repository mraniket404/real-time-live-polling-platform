import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type {
  ReactNode,
} from 'react';

import axios from 'axios';

import {
  useQueryClient,
} from '@tanstack/react-query';

import { toast } from 'sonner';

import {
  AuthContext,
} from './auth-context';

import type {
  AuthContextValue,
} from './auth-context';

import { authApi } from '../api/auth.api';

import {
  ApiError,
  getErrorMessage,
} from '../utils/api-error';

import {
  AUTH_EXPIRED_EVENT,
  AUTH_REFRESHED_EVENT,
  AUTH_REFRESH_BUFFER_MS,
  clearAuthSession,
  getAuthSession,
  getAccessToken,
  saveAuthSession,
  shouldRefreshAccessToken,
} from '../utils/token-storage';

import {
  refreshAccessToken,
  runAuthTransition,
} from '../utils/refresh-manager';

import type {
  AuthUser,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  UserRole,
} from '../types/auth.types';

interface AuthProviderProps {
  children: ReactNode;
}

const REFRESH_RETRY_DELAY_MS = 15_000;

function isUnauthorized(
  error: unknown,
): boolean {
  return (
    (
      error instanceof ApiError &&
      error.statusCode === 401
    ) ||
    (
      axios.isAxiosError(error) &&
      error.response?.status === 401
    )
  );
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const queryClient = useQueryClient();

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isLoggingIn, setIsLoggingIn] =
    useState(false);

  const [
    initializationError,
    setInitializationError,
  ] = useState<string | null>(null);

  const refreshTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  const authVersionRef = useRef(0);

  const loginInProgressRef = useRef(false);

  const logoutInProgressRef = useRef(false);

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      clearTimeout(refreshTimerRef.current);

      refreshTimerRef.current = null;
    }
  }, []);

  const resetAuthentication = useCallback(() => {
    authVersionRef.current += 1;

    clearRefreshTimer();

    clearAuthSession();

    void queryClient.cancelQueries();

    queryClient.clear();

    setUser(null);

    setIsLoading(false);

    setInitializationError(null);
  }, [
    clearRefreshTimer,
    queryClient,
  ]);

  const handleSessionExpired = useCallback(() => {
    resetAuthentication();

    toast.warning(
      'Your session has expired.',
      {
        id: 'auth-session-expired',
        description: 'Please sign in again.',
      },
    );
  }, [resetAuthentication]);

  const scheduleTokenRefresh = useCallback(
    function scheduleRefresh(
      retryDelay?: number,
    ): void {
      clearRefreshTimer();

      const session = getAuthSession();

      if (
        !session ||
        loginInProgressRef.current ||
        logoutInProgressRef.current
      ) {
        return;
      }

      const remainingTime =
        session.expiresAt -
        Date.now() -
        AUTH_REFRESH_BUFFER_MS;

      const delay = retryDelay ??
        Math.max(1000, remainingTime);

      const currentVersion =
        authVersionRef.current;

      refreshTimerRef.current =
        setTimeout(async () => {
          if (
            currentVersion !== authVersionRef.current ||
            loginInProgressRef.current ||
            logoutInProgressRef.current
          ) {
            return;
          }

          try {
            const response =
              await refreshAccessToken();

            if (
              currentVersion !== authVersionRef.current
            ) {
              return;
            }

            setUser(response.user);

            scheduleRefresh();

          } catch (error: unknown) {
            if (
              currentVersion !== authVersionRef.current
            ) {
              return;
            }

            if (isUnauthorized(error)) {
              handleSessionExpired();

              return;
            }

            scheduleRefresh(
              REFRESH_RETRY_DELAY_MS,
            );
          }
        }, delay);
    },
    [
      clearRefreshTimer,
      handleSessionExpired,
    ],
  );

  const restoreSession = useCallback(async () => {
    if (
      loginInProgressRef.current ||
      logoutInProgressRef.current
    ) {
      return;
    }

    const currentVersion =
      ++authVersionRef.current;

    setIsLoading(true);

    setInitializationError(null);

    clearRefreshTimer();

    try {
      let currentUser: AuthUser;

      if (
        !getAccessToken() ||
        shouldRefreshAccessToken()
      ) {
        const response =
          await refreshAccessToken();

        currentUser = response.user;

      } else {
        currentUser =
          await authApi.getCurrentUser();
      }

      if (
        currentVersion !== authVersionRef.current
      ) {
        return;
      }

      setUser(currentUser);

      scheduleTokenRefresh();

    } catch (error: unknown) {
      if (
        currentVersion !== authVersionRef.current
      ) {
        return;
      }

      if (isUnauthorized(error)) {
        resetAuthentication();

        return;
      }

      setUser(null);

      setInitializationError(
        getErrorMessage(error),
      );

    } finally {
      if (
        currentVersion === authVersionRef.current
      ) {
        setIsLoading(false);
      }
    }
  }, [
    clearRefreshTimer,
    resetAuthentication,
    scheduleTokenRefresh,
  ]);

  const login = useCallback(
    async (
      credentials: LoginRequest,
    ): Promise<AuthUser> => {
      if (
        loginInProgressRef.current ||
        logoutInProgressRef.current
      ) {
        throw new Error(
          'Authentication operation already in progress.',
        );
      }

      loginInProgressRef.current = true;

      setIsLoggingIn(true);

      clearRefreshTimer();

      const currentVersion =
        ++authVersionRef.current;

      try {
        const response =
          await runAuthTransition(
            () => authApi.login(credentials),
          );

        if (
          currentVersion !== authVersionRef.current
        ) {
          throw new Error(
            'Login request was cancelled.',
          );
        }

        void queryClient.cancelQueries();

        queryClient.clear();

        saveAuthSession(
          response.accessToken,
          response.expiresIn,
        );

        setUser(response.user);

        setInitializationError(null);

        setIsLoading(false);

        return response.user;

      } finally {
        loginInProgressRef.current = false;

        setIsLoggingIn(false);

        if (getAuthSession()) {
          scheduleTokenRefresh();
        }
      }
    },
    [
      clearRefreshTimer,
      queryClient,
      scheduleTokenRefresh,
    ],
  );

  const register = useCallback(
    async (
      payload: RegisterRequest,
    ): Promise<RegisterResponse> => {
      return authApi.register(payload);
    },
    [],
  );

  const logout = useCallback(async () => {
    if (
      logoutInProgressRef.current ||
      loginInProgressRef.current
    ) {
      return;
    }

    logoutInProgressRef.current = true;

    authVersionRef.current += 1;

    clearRefreshTimer();

    try {
      await runAuthTransition(
        () => authApi.logout(),
      );

      resetAuthentication();

      toast.success(
        'You have been signed out.',
      );

    } catch {
      toast.error(
        'Unable to sign out securely.',
        {
          description:
            'Please check your connection and try again.',
        },
      );

    } finally {
      logoutInProgressRef.current = false;

      if (getAuthSession()) {
        scheduleTokenRefresh();
      }
    }
  }, [
    clearRefreshTimer,
    resetAuthentication,
    scheduleTokenRefresh,
  ]);

  const hasRole = useCallback(
    (...roles: UserRole[]): boolean => {
      if (!user) {
        return false;
      }

      return roles.includes(user.role);
    },
    [user],
  );

  useEffect(() => {
    const handleExpired = () => {
      if (
        loginInProgressRef.current ||
        logoutInProgressRef.current
      ) {
        return;
      }

      if (getAuthSession() || user) {
        handleSessionExpired();
      } else {
        resetAuthentication();
      }
    };

    window.addEventListener(
      AUTH_EXPIRED_EVENT,
      handleExpired,
    );

    window.addEventListener(
      AUTH_REFRESHED_EVENT,
      scheduleOnRefresh,
    );

    function scheduleOnRefresh() {
      scheduleTokenRefresh();
    }

    return () => {
      window.removeEventListener(
        AUTH_EXPIRED_EVENT,
        handleExpired,
      );

      window.removeEventListener(
        AUTH_REFRESHED_EVENT,
        scheduleOnRefresh,
      );
    };
  }, [
    user,
    handleSessionExpired,
    resetAuthentication,
    scheduleTokenRefresh,
  ]);

  useEffect(() => {
    void restoreSession();

    return () => {
      authVersionRef.current += 1;

      clearRefreshTimer();
    };
  }, [
    restoreSession,
    clearRefreshTimer,
  ]);

  useEffect(() => {
    const checkExpiration = async () => {
      if (
        document.visibilityState !== 'visible' ||
        !user ||
        loginInProgressRef.current ||
        logoutInProgressRef.current ||
        !shouldRefreshAccessToken()
      ) {
        return;
      }

      const currentVersion =
        authVersionRef.current;

      try {
        const response =
          await refreshAccessToken();

        if (
          currentVersion !== authVersionRef.current
        ) {
          return;
        }

        setUser(response.user);

        scheduleTokenRefresh();

      } catch (error: unknown) {
        if (
          currentVersion !== authVersionRef.current
        ) {
          return;
        }

        if (isUnauthorized(error)) {
          handleSessionExpired();

          return;
        }

        scheduleTokenRefresh(
          REFRESH_RETRY_DELAY_MS,
        );
      }
    };

    document.addEventListener(
      'visibilitychange',
      checkExpiration,
    );

    window.addEventListener(
      'online',
      checkExpiration,
    );

    return () => {
      document.removeEventListener(
        'visibilitychange',
        checkExpiration,
      );

      window.removeEventListener(
        'online',
        checkExpiration,
      );
    };
  }, [
    user,
    handleSessionExpired,
    scheduleTokenRefresh,
  ]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,

      isAuthenticated: user !== null,

      isLoading,

      isLoggingIn,

      initializationError,

      login,

      register,

      logout,

      restoreSession,

      hasRole,
    }),
    [
      user,
      isLoading,
      isLoggingIn,
      initializationError,
      login,
      register,
      logout,
      restoreSession,
      hasRole,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}