/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_MODE?: "offline" | "msw" | "online";
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SWAGGERIZER_ADMIN_URL?: string;
  readonly VITE_ONLINE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
