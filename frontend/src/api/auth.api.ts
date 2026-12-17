import {
  authApiClient,
  publicAuthApiClient,
} from './api-client';

import { refreshApi } from './refresh.api';

import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from '../types/auth.types';

export const authApi = {
  async login(
    credentials: LoginRequest,
  ): Promise<LoginResponse> {
    const response =
      await publicAuthApiClient.post<LoginResponse>(
        '/auth/login',
        credentials,
      );

    return response.data;
  },

  async register(
    payload: RegisterRequest,
  ): Promise<RegisterResponse> {
    const response =
      await publicAuthApiClient.post<RegisterResponse>(
        '/auth/register',
        payload,
      );

    return response.data;
  },

  async getCurrentUser(): Promise<AuthUser> {
    const response =
      await authApiClient.get<AuthUser>(
        '/auth/me',
      );

    return response.data;
  },

  async logout(): Promise<void> {
    await refreshApi.logout();
  },
};