import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { getApiMode } from "./lib/api-mutator";
import { startMswMode } from "./lib/msw-runtime";

async function bootstrap() {
  if (getApiMode() === "msw") {
    try {
      await startMswMode();
    } catch (err) {
      console.warn("[swaggerizer-demo] Could not start MSW service worker:", err);
    }
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

bootstrap();
