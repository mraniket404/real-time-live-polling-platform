import { ConfigService } from '@nestjs/config';

export interface RefreshTokenConfig {
  ttl: number;
  cookieName: string;
  cookieSecure: boolean;
}

export function getRefreshTokenConfig(
  configService: ConfigService,
): RefreshTokenConfig {
  const ttl = Number(
    configService.get<string>(
      'JWT_REFRESH_TOKEN_TTL',
      '604800',
    ),
  );

  if (!Number.isSafeInteger(ttl) || ttl <= 0) {
    throw new Error(
      'JWT_REFRESH_TOKEN_TTL must be a positive integer',
    );
  }

  const cookieName = configService.get<string>(
    'REFRESH_COOKIE_NAME',
    'livepoll_refresh',
  );

  if (!/^[a-zA-Z0-9_-]+$/.test(cookieName)) {
    throw new Error(
      'Invalid REFRESH_COOKIE_NAME',
    );
  }

  const secureValue = configService.get<string>(
    'REFRESH_COOKIE_SECURE',
    'true',
  );

  if (!['true', 'false'].includes(secureValue)) {
    throw new Error(
      'REFRESH_COOKIE_SECURE must be true or false',
    );
  }

  return {
    ttl,
    cookieName,
    cookieSecure: secureValue === 'true',
  };
}