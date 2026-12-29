// The generated MSW mocks in Node: the same scenarios as the browser, no server needed.
import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { setupServer } from "msw/node";
import { createSwaggerizerMocks } from "swaggerizer/msw";
import { manifest as inventory } from "../src/api/inventory/swaggerizer";
import { manifest as products } from "../src/api/products/swaggerizer";

const mocks = createSwaggerizerMocks({ manifests: [products, inventory], storageKey: false });
const server = setupServer(...mocks.handlers);
const BASE = "https://dummyjson.com";

before(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => mocks.reset());
after(() => server.close());

test("switches a scenario for a test", async () => {
  await mocks.select({ method: "get", route: "/products", code: "500" });
  assert.equal((await fetch(`${BASE}/products`)).status, 500);
});

test("serves a custom response", async () => {
  await mocks.select({
    method: "get",
    route: "/products",
    mode: "custom",
    custom: { status: 423, body: { locked: true } },
  });
  const res = await fetch(`${BASE}/products`);
  assert.equal(res.status, 423);
  assert.deepEqual(await res.json(), { locked: true });
});

test("keeps the scenarios added from code", async () => {
  await mocks.select({ method: "get", route: "/inventory/{sku}", example: "soldOut" });
  assert.equal((await (await fetch(`${BASE}/inventory/A`)).json()).onHand, 0);
});
