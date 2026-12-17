import type {
  StoredAuthSession,
} from '../types/auth.types';

const AUTH_STORAGE_KEY = 'livepoll.auth.session';

export const AUTH_EXPIRED_EVENT =
  'livepoll:auth-expired';

export const AUTH_REFRESHED_EVENT =
  'livepoll:auth-refreshed';

export const AUTH_LOGOUT_EVENT =
  'livepoll:auth-logout';

export const AUTH_REFRESH_BUFFER_MS =
  60_000;

export function clearAuthSession(): void {
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

export function saveAuthSession(
  accessToken: string,
  expiresIn: number,
): void {
  if (
    !accessToken ||
    !Number.isFinite(expiresIn) ||
    expiresIn <= 0
  ) {
    throw new Error(
      'Invalid authentication session',
    );
  }

  const session: StoredAuthSession = {
    accessToken,

    expiresAt:
      Date.now() + expiresIn * 1000,
  };

  sessionStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify(session),
  );
}

export function getAuthSession():
  StoredAuthSession | null {
  const storedSession =
    sessionStorage.getItem(AUTH_STORAGE_KEY);

  if (!storedSession) {
    return null;
  }

  try {
    const session: StoredAuthSession =
      JSON.parse(storedSession);

    if (
      !session ||
      typeof session.accessToken !== 'string' ||
      !session.accessToken ||
      typeof session.expiresAt !== 'number' ||
      !Number.isFinite(session.expiresAt)
    ) {
      clearAuthSession();

      return null;
    }

    return session;

  } catch {
    clearAuthSession();

    return null;
  }
}

export function isAccessTokenExpired(): boolean {
  const session = getAuthSession();

  return (
    !session ||
    Date.now() >= session.expiresAt
  );
}

export function shouldRefreshAccessToken(
  bufferMs = AUTH_REFRESH_BUFFER_MS,
): boolean {
  const session = getAuthSession();

  return (
    !session ||
    session.expiresAt - Date.now() <= bufferMs
  );
}

export function getAccessToken(): string | null {
  const session = getAuthSession();

  if (
    !session ||
    Date.now() >= session.expiresAt
  ) {
    return null;
  }

  return session.accessToken;
}

export function isAuthenticated(): boolean {
  return getAccessToken() !== null;
}

export function notifyAuthRefreshed(): void {
  window.dispatchEvent(
    new Event(AUTH_REFRESHED_EVENT),
  );
}

export function expireAuthSession(): void {
  clearAuthSession();

  window.dispatchEvent(
    new Event(AUTH_EXPIRED_EVENT),
  );
}

export function notifyAuthLogout(): void {
  clearAuthSession();

  window.dispatchEvent(
    new Event(AUTH_LOGOUT_EVENT),
  );
}