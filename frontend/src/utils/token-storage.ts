import type {
  StoredAuthSession,
} from '../types/auth.types';

const AUTH_STORAGE_KEY = 'livepoll.auth.session';

export const AUTH_EXPIRED_EVENT =
  'livepoll:auth-expired';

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
    throw new Error('Invalid authentication session');
  }

  const session: StoredAuthSession = {
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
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
      !Number.isFinite(session.expiresAt) ||
      Date.now() >= session.expiresAt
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

export function getAccessToken(): string | null {
  return getAuthSession()?.accessToken ?? null;
}

export function isAuthenticated(): boolean {
  return getAuthSession() !== null;
}

export function expireAuthSession(): void {
  clearAuthSession();

  window.dispatchEvent(
    new Event(AUTH_EXPIRED_EVENT),
  );
}