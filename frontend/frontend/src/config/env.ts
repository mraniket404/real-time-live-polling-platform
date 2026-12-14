function getRequiredEnv(
  name: string,
  value: string | undefined,
): string {
  const normalizedValue = value?.trim();

  if (!normalizedValue) {
    throw new Error(
      `Missing environment variable: ${name}`,
    );
  }

  return normalizedValue;
}

function getApiUrl(
  name: string,
  value: string | undefined,
): string {
  const rawUrl = getRequiredEnv(
    name,
    value,
  );

  try {
    // Supports absolute and relative URLs.

    const parsedUrl = new URL(
      rawUrl,
      window.location.origin,
    );

    if (
      parsedUrl.protocol !== 'http:' &&
      parsedUrl.protocol !== 'https:'
    ) {
      throw new Error(
        'Unsupported URL protocol',
      );
    }

    return parsedUrl.href.replace(
      /\/+$/,
      '',
    );
  } catch {
    throw new Error(
      `Invalid URL in environment variable: ${name}`,
    );
  }
}

function getSocketUrl(
  value: string | undefined,
): string {
  const rawUrl = getRequiredEnv(
    'VITE_SOCKET_URL',
    value,
  );

  try {
    const parsedUrl = new URL(
      rawUrl,
      window.location.origin,
    );

    if (
      parsedUrl.protocol !== 'http:' &&
      parsedUrl.protocol !== 'https:'
    ) {
      throw new Error(
        'Unsupported WebSocket URL protocol',
      );
    }

    return parsedUrl.origin;
  } catch {
    throw new Error(
      'Invalid VITE_SOCKET_URL',
    );
  }
}

function getApiTimeout(
  value: string | undefined,
): number {
  const timeout = Number(
    value ?? '10000',
  );

  if (
    !Number.isSafeInteger(timeout) ||
    timeout <= 0
  ) {
    throw new Error(
      'VITE_API_TIMEOUT must be a positive integer',
    );
  }

  return timeout;
}

export const env = Object.freeze({
  appName:
    import.meta.env.VITE_APP_NAME?.trim() ||
    'LivePoll',

  authApiUrl: getApiUrl(
    'VITE_AUTH_API_URL',
    import.meta.env.VITE_AUTH_API_URL,
  ),

  sessionApiUrl: getApiUrl(
    'VITE_SESSION_API_URL',
    import.meta.env.VITE_SESSION_API_URL,
  ),

  responseApiUrl: getApiUrl(
    'VITE_RESPONSE_API_URL',
    import.meta.env.VITE_RESPONSE_API_URL,
  ),

  socketUrl: getSocketUrl(
    import.meta.env.VITE_SOCKET_URL,
  ),

  apiTimeout: getApiTimeout(
    import.meta.env.VITE_API_TIMEOUT,
  ),
});