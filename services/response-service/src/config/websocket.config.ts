import { ConfigService } from '@nestjs/config';

export interface WebSocketConfig {
  allowedOrigins: string[];
  pingInterval: number;
  pingTimeout: number;
  maxHttpBufferSize: number;
}

function getPositiveInteger(
  configService: ConfigService,
  key: string,
  fallback: number,
): number {
  const value = Number(
    configService.get<string>(key) ?? fallback,
  );

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`Invalid configuration: ${key}`);
  }

  return value;
}

export function getWebSocketConfig(
  configService: ConfigService,
): WebSocketConfig {
  const allowedOrigins = configService
    .getOrThrow<string>('WS_ALLOWED_ORIGINS')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (allowedOrigins.length === 0) {
    throw new Error('WS_ALLOWED_ORIGINS cannot be empty');
  }

  for (const origin of allowedOrigins) {
    const url = new URL(origin);

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.origin !== origin
    ) {
      throw new Error('Invalid WebSocket origin');
    }
  }

  return {
    allowedOrigins,
    pingInterval: getPositiveInteger(
      configService,
      'WS_PING_INTERVAL',
      25000,
    ),
    pingTimeout: getPositiveInteger(
      configService,
      'WS_PING_TIMEOUT',
      20000,
    ),
    maxHttpBufferSize: getPositiveInteger(
      configService,
      'WS_MAX_HTTP_BUFFER_SIZE',
      100000,
    ),
  };
}