export const USER_ROLES = {
  ADMIN: 'ADMIN',
  HOST: 'HOST',
  PARTICIPANT: 'PARTICIPANT',
} as const;

export type UserRole =
  (typeof USER_ROLES)[keyof typeof USER_ROLES];

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export type RefreshResponse = LoginResponse;

export type RegisterResponse = AuthUser;

export interface StoredAuthSession {
  accessToken: string;
  expiresAt: number;
}