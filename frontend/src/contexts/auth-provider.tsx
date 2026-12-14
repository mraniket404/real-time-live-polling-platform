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
  clearAuthSession,
  getAuthSession,
  saveAuthSession,
} from '../utils/token-storage';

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

  const expiryTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  const authVersionRef = useRef(0);

  const loginInProgressRef = useRef(false);

  const clearExpiryTimer = useCallback(() => {
    if (expiryTimerRef.current !== null) {
      clearTimeout(expiryTimerRef.current);

      expiryTimerRef.current = null;
    }
  }, []);

  const resetAuthentication = useCallback(() => {
    authVersionRef.current += 1;

    clearExpiryTimer();

    clearAuthSession();

    void queryClient.cancelQueries();

    queryClient.clear();

    setUser(null);

    setIsLoading(false);

    setInitializationError(null);
  }, [clearExpiryTimer, queryClient]);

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

  const scheduleTokenExpiration = useCallback(() => {
    clearExpiryTimer();

    const session = getAuthSession();

    if (!session) {
      handleSessionExpired();

      return;
    }

    const remainingTime =
      session.expiresAt - Date.now();

    if (remainingTime <= 0) {
      handleSessionExpired();

      return;
    }

    expiryTimerRef.current = setTimeout(
      handleSessionExpired,
      remainingTime,
    );
  }, [
    clearExpiryTimer,
    handleSessionExpired,
  ]);

  const restoreSession = useCallback(async () => {
    const currentVersion =
      ++authVersionRef.current;

    setIsLoading(true);

    setInitializationError(null);

    const session = getAuthSession();

    if (!session) {
      resetAuthentication();

      return;
    }

    try {
      const currentUser =
        await authApi.getCurrentUser();

      if (
        currentVersion !== authVersionRef.current
      ) {
        return;
      }

      if (!getAuthSession()) {
        handleSessionExpired();

        return;
      }

      setUser(currentUser);

      scheduleTokenExpiration();
    } catch (error: unknown) {
      if (
        currentVersion !== authVersionRef.current
      ) {
        return;
      }

      if (
        error instanceof ApiError &&
        error.statusCode === 401
      ) {
        handleSessionExpired();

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
    resetAuthentication,
    handleSessionExpired,
    scheduleTokenExpiration,
  ]);

  const login = useCallback(
    async (
      credentials: LoginRequest,
    ): Promise<AuthUser> => {
      if (loginInProgressRef.current) {
        throw new Error(
          'Login is already in progress.',
        );
      }

      loginInProgressRef.current = true;

      setIsLoggingIn(true);

      const currentVersion =
        ++authVersionRef.current;

      try {
        const response =
          await authApi.login(credentials);

        if (
          currentVersion !== authVersionRef.current
        ) {
          throw new Error(
            'Login request was cancelled.',
          );
        }

        clearExpiryTimer();

        void queryClient.cancelQueries();

        queryClient.clear();

        saveAuthSession(
          response.accessToken,
          response.expiresIn,
        );

        setUser(response.user);

        setInitializationError(null);

        scheduleTokenExpiration();

        return response.user;
      } finally {
        loginInProgressRef.current = false;

        setIsLoggingIn(false);
      }
    },
    [
      clearExpiryTimer,
      queryClient,
      scheduleTokenExpiration,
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

  const logout = useCallback(() => {
    resetAuthentication();

    toast.success(
      'You have been signed out.',
    );
  }, [resetAuthentication]);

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
    window.addEventListener(
      AUTH_EXPIRED_EVENT,
      handleSessionExpired,
    );

    void restoreSession();

    return () => {
      authVersionRef.current += 1;

      clearExpiryTimer();

      window.removeEventListener(
        AUTH_EXPIRED_EVENT,
        handleSessionExpired,
      );
    };
  }, [
    restoreSession,
    clearExpiryTimer,
    handleSessionExpired,
  ]);

  useEffect(() => {
    const checkExpiration = () => {
      if (
        document.visibilityState === 'visible' &&
        user &&
        !getAuthSession()
      ) {
        handleSessionExpired();
      }
    };

    document.addEventListener(
      'visibilitychange',
      checkExpiration,
    );

    return () => {
      document.removeEventListener(
        'visibilitychange',
        checkExpiration,
      );
    };
  }, [user, handleSessionExpired]);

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