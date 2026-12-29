// Drives the mock server from tests. Per-request headers keep parallel tests independent.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { createServer, type Server } from "node:http";
import { after, before, test } from "node:test";
import { createSwaggerizerFromConfig } from "swaggerizer";

let server: Server;
let base: string;
let swaggerizer: Awaited<ReturnType<typeof createSwaggerizerFromConfig>>;

before(async () => {
  swaggerizer = await createSwaggerizerFromConfig("swaggerizer.config.ts", {
    // A throwaway file, so choices saved from the admin page cannot change the results.
    stateFile: join(mkdtempSync(join(tmpdir(), "swaggerizer-")), "state.json"),
  });
  server = createServer((req, res) => swaggerizer.handler(req, res));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  await swaggerizer.close();
  server.close();
});

const get = (path: string, scenario?: string) =>
  fetch(`${base}${path}`, { headers: scenario ? { "X-Swaggerizer-Scenario": scenario } : {} });

test("answers from a custom handler by default", async () => {
  const res = await get("/products");
  assert.equal(res.headers.get("X-Swaggerizer-Scenario"), "200:handler");
});

test("overrides one request with a header", async () => {
  assert.equal((await get("/products", "500")).status, 500);
  assert.deepEqual(await (await get("/orders", "noOrders")).json(), []);
});

test("serves scenarios added from code to a Swagger 2.0 spec", async () => {
  assert.equal((await (await get("/inventory/X", "soldOut")).json()).onHand, 0);
  assert.equal((await get("/inventory/X", "unknownSku")).status, 404);
});

test("matches an aliased prefix", async () => {
  assert.equal((await get("/warehouse/inventory")).status, 200);
});

test("rejects requests the spec forbids", async () => {
  const res = await fetch(`${base}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId: 1, quantity: 99 }),
  });
  assert.equal(res.status, 400);
  assert.equal(res.headers.get("X-Swaggerizer-Validation"), "failed");
});

test("remembers a placed order", async () => {
  await fetch(`${base}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId: 3, quantity: 2 }),
  });
  const orders = (await (await get("/orders")).json()) as Array<{ productId: number }>;
  assert.equal(orders[0]?.productId, 3);
});
