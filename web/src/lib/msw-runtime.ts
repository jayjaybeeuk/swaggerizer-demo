import { setupWorker, type SetupWorker } from "msw/browser";
import { mountDebugMenu, type DebugMenu } from "swaggerizer/debug-menu";
import type { SwaggerizerMocks } from "swaggerizer/msw";
import { orderHandlers } from "../../../api/handlers/orders";
import { productHandlers } from "../../../api/handlers/products";
import { createMocks } from "../api";
import { SWAGGERIZER_ADMIN_URL } from "./api-mutator";

const SYNC_STORAGE_KEY = "swaggerizer-demo:msw-admin-sync";

export function isAdminSyncEnabled(): boolean {
  return window.localStorage.getItem(SYNC_STORAGE_KEY) === "on";
}

/** The sync target is fixed when the mocks are created, so this reloads the page. */
export function setAdminSync(enabled: boolean): void {
  window.localStorage.setItem(SYNC_STORAGE_KEY, enabled ? "on" : "off");
  window.location.reload();
}

let worker: SetupWorker | null = null;
let mocksInstance: SwaggerizerMocks | null = null;
let debugMenu: DebugMenu | null = null;
let mswStarted = false;

export function getMswMocks(): SwaggerizerMocks | null {
  return mocksInstance;
}

export function getDebugMenu(): DebugMenu | null {
  return debugMenu;
}

export function isMswRunning(): boolean {
  return mswStarted;
}

/**
 * Starts the Swaggerizer-generated MSW service worker in the browser and
 * mounts the floating Swaggerizer Debug Menu.
 */
export async function startMswMode(): Promise<{ mocks: SwaggerizerMocks; menu: DebugMenu }> {
  if (!mocksInstance) {
    mocksInstance = createMocks({
      // With a server, choices follow the admin page and MSW requests show in its live log.
      server: isAdminSyncEnabled() ? SWAGGERIZER_ADMIN_URL : undefined,
      // The same handlers the mock server uses (api/swaggerizer.config.ts).
      handlers: { ...productHandlers, ...orderHandlers },
    });
  }

  if (!worker) {
    worker = setupWorker(...mocksInstance.handlers);
  }

  if (!mswStarted) {
    await worker.start({
      onUnhandledRequest: "bypass",
      quiet: true,
    });
    mswStarted = true;
  }

  if (!debugMenu) {
    debugMenu = mountDebugMenu(mocksInstance, {
      position: "bottom-right",
      title: "Swaggerizer Mocks (MSW)",
    });
  }

  return { mocks: mocksInstance, menu: debugMenu };
}

export function stopMswMode(): void {
  if (worker && mswStarted) {
    worker.stop();
    mswStarted = false;
  }
  if (debugMenu) {
    debugMenu.destroy();
    debugMenu = null;
  }
}
