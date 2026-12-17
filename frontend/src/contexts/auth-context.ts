import { createContext } from 'react';

import type {
  AuthUser,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  UserRole,
} from '../types/auth.types';

export interface AuthContextValue {
  user: AuthUser | null;

  isAuthenticated: boolean;

  isLoading: boolean;

  isLoggingIn: boolean;

  initializationError: string | null;

  login: (
    credentials: LoginRequest,
  ) => Promise<AuthUser>;

  register: (
    payload: RegisterRequest,
  ) => Promise<RegisterResponse>;

  logout: () => Promise<void>;

  restoreSession: () => Promise<void>;

  hasRole: (...roles: UserRole[]) => boolean;
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined,
  );