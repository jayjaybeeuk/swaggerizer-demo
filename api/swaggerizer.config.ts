import { defineConfig } from "swaggerizer/config";
import { orderHandlers } from "./handlers/orders";
import { productHandlers } from "./handlers/products";
import { inventoryScenarios } from "./scenarios";

const orval = {
  override: {
    mutator: { path: "../web/src/lib/api-mutator.ts", name: "apiFetch" },
  },
};

export default defineConfig({
  port: 8080,
  host: "localhost", // the admin API has no authentication, so stay off the network
  delay: 0, // default latency for every operation, in ms
  stateFile: ".swaggerizer/state.json", // admin page choices survive restarts
  validate: "warn",
  // Forwards requests no spec declares. Opt-in, so stray local traffic never leaves your machine:
  // SWAGGERIZER_FALLBACK=https://dummyjson.com npm run api:serve, then GET /quotes/1
  fallback: process.env.SWAGGERIZER_FALLBACK,
  allowOrigins: ["http://localhost:5173"], // loopback is always allowed; add LAN or container hosts here
  output: "../web/src/api",
  client: "fetch",
  specs: {
    // OpenAPI 3.0: named examples, custom handlers, a real upstream
    products: {
      file: "specs/products.yaml",
      proxy: "https://dummyjson.com",
      defaults: { getUpstreamStatus: { mode: "proxy" } }, // starts as "Real API"
      handlers: productHandlers,
      orval,
    },
    // OpenAPI 3.1: stateful journey, enforced validation, a trimmed surface
    orders: {
      file: "specs/orders.yaml",
      proxy: false, // no upstream
      exclude: ["deleteOrder"],
      validate: "enforce",
      validateIgnore: ["GET /orders"],
      handlers: orderHandlers,
      orval,
    },
    // Swagger 2.0: converted on load, scenarios added from code, reachable under a second prefix
    inventory: {
      file: "specs/inventory.yaml",
      // Set INVENTORY_SPEC_URL and run `npm run api:pull` to refresh the committed copy.
      source: process.env.INVENTORY_SPEC_URL,
      proxy: false,
      aliases: { "/warehouse/": "/" },
      scenarios: inventoryScenarios,
      orval,
    },
  },
});
