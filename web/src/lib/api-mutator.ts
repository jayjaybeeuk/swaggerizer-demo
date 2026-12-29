export const API_MODE = {
  offline: "offline",
  msw: "msw",
  online: "online",
} as const;

export type ApiMode = (typeof API_MODE)[keyof typeof API_MODE];

export const ONLINE_API_URL =
  import.meta.env.VITE_ONLINE_API_URL || "https://dummyjson.com";
export const OFFLINE_API_URL =
  import.meta.env.VITE_API_BASE_URL && import.meta.env.VITE_API_MODE !== "online"
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:8080";
export const SWAGGERIZER_ADMIN_URL =
  import.meta.env.VITE_SWAGGERIZER_ADMIN_URL || "http://localhost:8080/swaggerizer";

const MODE_STORAGE_KEY = "swaggerizer-demo:api-mode";

function resolveInitialMode(): ApiMode {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === API_MODE.offline || saved === API_MODE.msw || saved === API_MODE.online) {
      return saved;
    }
  }
  const envMode = import.meta.env.VITE_API_MODE;
  if (envMode === API_MODE.online || envMode === API_MODE.msw || envMode === API_MODE.offline) {
    return envMode;
  }
  return API_MODE.offline;
}

let currentMode: ApiMode = resolveInitialMode();
let lastResponseMeta: {
  url: string;
  status: number;
  scenarioHeader: string | null;
  validationHeader: string | null;
  proxiedHeader: string | null;
  durationMs: number;
  timestamp: string;
} | null = null;

const metaListeners = new Set<() => void>();

export function getApiMode(): ApiMode {
  return currentMode;
}

export function setApiMode(mode: ApiMode): void {
  currentMode = mode;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode);
  }
}

export function getApiBaseUrl(mode: ApiMode = currentMode): string {
  if (mode === API_MODE.online || mode === API_MODE.msw) {
    return ONLINE_API_URL.replace(/\/$/, "");
  }
  return OFFLINE_API_URL.replace(/\/$/, "");
}

export function getLastResponseMeta() {
  return lastResponseMeta;
}

export function subscribeResponseMeta(listener: () => void): () => void {
  metaListeners.add(listener);
  return () => {
    metaListeners.delete(listener);
  };
}

/**
 * Custom fetch mutator used by the Orval-generated Swaggerizer client.
 * Routes requests to either the live online API or the local/MSW offline API,
 * and captures Swaggerizer response headers for live UI diagnostics.
 */
export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const resolvedUrl = /^https?:\/\//i.test(url)
    ? url
    : `${baseUrl}${url.startsWith("/") ? url : `/${url}`}`;

  const startedAt = performance.now();
  const response = await fetch(resolvedUrl, {
    ...options,
    headers: {
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
      ...options?.headers,
    },
  });
  const durationMs = Math.round(performance.now() - startedAt);

  lastResponseMeta = {
    url: resolvedUrl,
    status: response.status,
    scenarioHeader: response.headers.get("X-Swaggerizer-Scenario"),
    validationHeader: response.headers.get("X-Swaggerizer-Validation"),
    proxiedHeader: response.headers.get("X-Swaggerizer-Proxied"),
    durationMs,
    timestamp: new Date().toLocaleTimeString(),
  };
  metaListeners.forEach((fn) => fn());

  const contentType = response.headers.get("content-type") ?? "";
  let data: unknown = undefined;
  if (response.status !== 204) {
    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = text ? JSON.parse(text) : undefined;
      } catch {
        data = text;
      }
    }
  }

  return {
    data,
    status: response.status,
    headers: response.headers,
  } as T;
}
