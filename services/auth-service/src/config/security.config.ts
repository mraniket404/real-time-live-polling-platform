import { ConfigService } from '@nestjs/config';

export function getPositiveInteger(
  configService: ConfigService,
  key: string,
  defaultValue: number,
): number {
  const value = Number(
    configService.get(key, defaultValue),
  );

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(
      `${key} must be a positive integer`,
    );
  }

  return value;
}

export function getCorsOrigins(
  configService: ConfigService,
): string[] {
  const origins = configService
    .get<string>(
      'CORS_ORIGINS',
      'http://localhost:5173',
    )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error(
      'At least one CORS origin is required',
    );
  }

  for (const origin of origins) {
    const url = new URL(origin);

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.origin !== origin
    ) {
      throw new Error(
        `Invalid CORS origin: ${origin}`,
      );
    }
  }

  return [...new Set(origins)];
}