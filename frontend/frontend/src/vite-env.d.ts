/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME: string;
  readonly VITE_AUTH_API_URL: string;
  readonly VITE_SESSION_API_URL: string;
  readonly VITE_RESPONSE_API_URL: string;
  readonly VITE_SOCKET_URL: string;
  readonly VITE_API_TIMEOUT: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}