import { ConfigService } from '@nestjs/config';

// Validate positive integer configuration values.

export function getPositiveInteger(
  configService: ConfigService,
  key: string,
): number {
  const rawValue =
    configService.getOrThrow<string>(key);

  const value = Number(rawValue);

  if (
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw new Error(
      `${key} must be a positive integer`,
    );
  }

  return value;
}

// Validate allowed CORS origins.

export function getCorsOrigins(
  configService: ConfigService,
): string[] {
  const rawOrigins =
    configService.getOrThrow<string>(
      'CORS_ORIGINS',
    );

  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error(
      'CORS_ORIGINS must contain at least one origin',
    );
  }

  for (const origin of origins) {
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(origin);
    } catch {
      throw new Error(
        `Invalid CORS origin: ${origin}`,
      );
    }

    if (
      !['http:', 'https:'].includes(
        parsedUrl.protocol,
      ) ||
      parsedUrl.origin !== origin
    ) {
      throw new Error(
        `Invalid CORS origin: ${origin}`,
      );
    }
  }

  return [...new Set(origins)];
}