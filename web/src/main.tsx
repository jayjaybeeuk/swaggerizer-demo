import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { API_MODE, getApiMode, setApiMode } from "./lib/api-mutator";
import { startMswMode } from "./lib/msw-runtime";

async function bootstrap() {
  let mswStartFailed = false;
  if (getApiMode() === API_MODE.msw) {
    try {
      await startMswMode();
    } catch (err) {
      console.warn("[swaggerizer-demo] Could not start MSW service worker:", err);
      // MSW mode addresses the live API and relies on the worker to intercept it.
      setApiMode(API_MODE.offline);
      mswStartFailed = true;
    }
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App mswStartFailed={mswStartFailed} />
    </StrictMode>
  );
}

bootstrap();
