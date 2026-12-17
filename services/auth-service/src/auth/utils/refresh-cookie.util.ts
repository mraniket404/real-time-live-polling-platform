import type {
  Request,
  Response,
  CookieOptions,
} from 'express';

import {
  RefreshTokenConfig,
} from '../../config/refresh-token.config';

function getCookieOptions(
  config: RefreshTokenConfig,
): CookieOptions {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'strict',
    path: '/',
  };
}

export function setRefreshCookie(
  response: Response,
  refreshToken: string,
  expiresAt: Date,
  config: RefreshTokenConfig,
): void {
  response.cookie(
    config.cookieName,
    refreshToken,
    {
      ...getCookieOptions(config),

      maxAge: Math.max(
        0,
        expiresAt.getTime() - Date.now(),
      ),
    },
  );
}

export function getRefreshCookie(
  request: Request,
  config: RefreshTokenConfig,
): string | null {
  const cookies = request.cookies as
    | Record<string, unknown>
    | undefined;

  const token = cookies?.[config.cookieName];

  return typeof token === 'string'
    ? token
    : null;
}

export function clearRefreshCookie(
  response: Response,
  config: RefreshTokenConfig,
): void {
  response.clearCookie(
    config.cookieName,
    getCookieOptions(config),
  );
}