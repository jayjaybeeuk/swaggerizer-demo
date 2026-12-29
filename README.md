# swaggerizer-demo

An end-to-end **Vite + React + TypeScript** example demonstrating how to use [**swaggerizer**](https://www.npmjs.com/package/swaggerizer) ([GitHub](https://github.com/jayjaybeeuk/swaggerizer)) (3.2) to turn OpenAPI 3.0, OpenAPI 3.1 and Swagger 2.0 specs into:

1. A **separate offline mock API** (`api/`) with live scenario switching, stateful handlers, request validation, and the Swaggerizer Admin UI.
2. A **typed frontend client & MSW mocks** (`web/src/api/`) generated via `swaggerizer generate` (Orval + MSW + contract snapshot).
3. A **Product Catalog web app** (`web/`) built with [`@jayjaybeeuk/shadcn-component-library`](https://github.com/jayjaybeeuk/shadcn-component-library) that runs cleanly in **three modes** — **Offline (`localhost:8080`)**, **Offline (In-Browser MSW + Debug Menu)**, and **Online (`https://dummyjson.com`)**.

![Product catalog running against the Swaggerizer mock server](docs/screenshots/catalog.png)

---

## Feature Tour

### Admin page (`http://localhost:8080/swaggerizer/`)

Three specs in one mock server. Switch whole specs on or off, pick responses, add delay, type a custom response, send an operation to the real API, and watch requests arrive.

![Admin page listing all three specs](docs/screenshots/admin-overview.png)

`GET /inventory/{sku}` has no examples in its Swagger 2.0 spec. `inStock`, `soldOut` and `unknownSku` (a 404 the spec never declared) are added from [`api/scenarios.ts`](api/scenarios.ts).

![Admin page with scenario overlays on the inventory lookup](docs/screenshots/admin-expanded.png)

### Stateful journeys and request validation

Orders you place show up in the next `GET /orders`. The Orders spec runs with `validate: "enforce"`, so a quantity above 10 is rejected the way a real API would reject it.

![Orders and warehouse stock tab](docs/screenshots/orders-inventory.png)
![A validation error returned by the mock](docs/screenshots/validation-toast.png)

### Playground

One-click experiments that each send a single request and show the equivalent `curl`: `X-Swaggerizer-Scenario` overrides, generated data, aliases, "Real API" defaults and contract-breaking requests.

![Playground tab showing a rejected request](docs/screenshots/playground.png)

### Browser mocks and debug menu

The same scenarios and handlers run in the browser with MSW, with no server. Press `Alt+Shift+S` for the debug menu. **Follow Admin page** makes the browser mocks obey a running mock server and report to its live log.

![Debug menu over the app in MSW mode](docs/screenshots/debug-menu.png)
![Placing an order with browser mocks only](docs/screenshots/msw-orders.png)

### Same client against the live API

![Online mode showing DummyJSON data](docs/screenshots/online.png)

### Component library views

| AG Grid | Highcharts |
| --- | --- |
| ![AG Grid table](docs/screenshots/ag-grid.png) | ![Highcharts analytics](docs/screenshots/analytics.png) |

![Dark mode with the Neptune theme and the Flash Sale scenario](docs/screenshots/dark-theme.png)

---

## Where each capability lives

| Capability | Where to look |
| --- | --- |
| OpenAPI 3.0 / 3.1 / Swagger 2.0 | `api/specs/` |
| Named examples, `custom` and `proxy` modes, delay | Admin page, app banner, debug menu |
| Scenario overlays | `api/scenarios.ts` |
| Stateful custom handlers, shared by server and MSW | `api/handlers/` |
| "Real API" by default (`defaults`), `proxy: false` | `GET /test`, Orders and Inventory in `api/swaggerizer.config.ts` |
| `exclude` (trim a spec) | `exclude: ["deleteOrder"]` |
| `aliases` | `/warehouse/inventory` |
| `fallback` for undeclared routes (opt-in) | `SWAGGERIZER_FALLBACK` |
| Request validation (`warn`, `enforce`, `validateIgnore`) | Config; `npm run api:serve:strict` |
| Per-request headers | Playground, `api/test/` |
| State file, `delay`, `host`, `allowOrigins` | `api/swaggerizer.config.ts` |
| Hosted specs and `pull` | `INVENTORY_SPEC_URL` + `npm run api:pull` |
| Generated client, models, MSW, faker, contract snapshot | `web/src/api/` |
| Debug menu and admin sync | `web/src/lib/msw-runtime.ts` |
| MSW in tests | `web/test/` |
| Programmatic use and embedding | `api/embed.mjs` |
| Contract-change warnings | `api:diff`, `api:diff:next`, `api:diff:json`, `api:diff:ci` |

---

## Project Architecture

The offline backend API contract & mock server live in `api/`, completely separate from the Vite web frontend in `web/`:

```text
swaggerizer-demo/
├── api/                         # Separate offline API & OpenAPI contract project
│   ├── specs/
│   │   ├── products.yaml        # OpenAPI 3.0.3 Product Catalog spec with named examples
│   │   ├── orders.yaml          # OpenAPI 3.1 orders spec (mock only)
│   │   └── inventory.yaml       # Swagger 2.0 warehouse spec (mock only)
│   ├── handlers/                # Stateful handlers shared with the browser mocks
│   ├── scenarios.ts             # Scenario overlays
│   ├── embed.mjs                # Swaggerizer mounted in your own server
│   ├── test/                    # Tests against the mock server
│   ├── specs-next/
│   │   └── products.yaml        # v1.1.0 candidate spec to demo `swaggerizer diff`
│   ├── swaggerizer.config.ts    # One config for all three specs
│   └── package.json
├── web/                         # Separate Vite + React 19 + Tailwind v4 frontend
│   ├── public/
│   │   └── mockServiceWorker.js # MSW browser service worker
│   ├── src/
│   │   ├── api/                 # Generated by `swaggerizer generate` (client, models, MSW, contract)
│   │   ├── components/          # Product cards, AG Grid table, Highcharts analytics, dialogs, banner
│   │   ├── lib/
│   │   │   ├── api-mutator.ts   # Routes Orval client to localhost:8080 or live online API
│   │   │   └── msw-runtime.ts   # Starts MSW + mounts Swaggerizer floating Debug Menu
│   │   └── App.tsx
│   ├── test/                    # Tests using the generated MSW mocks
│   ├── .env.offline             # Points to http://localhost:8080
│   ├── .env.msw                 # Runs 100% offline in browser via generated MSW mocks
│   ├── .env.online              # Points directly to https://dummyjson.com
│   └── package.json
└── package.json                 # Convenience root scripts
```

---

## Quick Start

Requires **Node.js 24+**. The frontend imports the handlers in `api/handlers/`, so install both projects even if you only build `web/`.

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Choose how to run the demo

#### Option A — Offline with Separate Local Swaggerizer API (`localhost:8080`)

Run the separate offline API and Vite frontend side by side:

```bash
# Terminal 1 — start the separate Swaggerizer offline mock API
npm run api:serve
# → Mock API:  http://localhost:8080
# → Admin UI:  http://localhost:8080/swaggerizer/

# Terminal 2 — start the Vite frontend in offline mode
npm run web:dev:offline
# → Web app:   http://localhost:5173
```

Or launch both in one command:

```bash
npm run dev:offline
```

Open **http://localhost:5173** and **http://localhost:8080/swaggerizer/** — switch any endpoint scenario (`catalog`, `flashSale`, `lowStockAlert`, `emptyCatalog`, `500`, `503`, `400`, `422`, custom delay, or **Real API proxy**) in the Admin UI or directly from the banner in the web app and watch the UI respond immediately.

#### Option B — 100% Offline In-Browser MSW Mode (No Backend Server Needed)

```bash
npm run dev:msw
```

Uses the Swaggerizer-generated MSW handlers (`web/src/api/`) and mounts the floating **Swaggerizer Debug Menu** (`Alt+Shift+S`). No backend process is required, and switching any operation to **Real API** (`passthrough()`) forwards just that endpoint to `https://dummyjson.com`.

#### Option C — Online Mode (Live Backend API)

```bash
npm run dev:online
```

Calls the live [DummyJSON Products API](https://dummyjson.com/products) directly with the exact same Orval-generated TypeScript client — no mock server and no MSW service worker.

> You can also switch between **Offline (`localhost:8080`)**, **Offline (Browser MSW)**, and **Online (DummyJSON)** live at any time from the connection bar at the top of the page.

---

## Regenerating the API Contract & Checking Breaking Changes

Edit a spec in `api/specs/` and run:

```bash
# Check what changed compared to web/src/api/products/swaggerizer.contract.json
npm run api:diff

# Preview breaking-change warnings against the sample v1.1.0 candidate spec
npm run api:diff:next

# Machine-readable report, or fail CI on breaking changes
npm run api:diff:json
npm run api:diff:ci

# Regenerate the typed client, TypeScript models, MSW handlers, and contract snapshot
npm run api:generate
```

---

## Tests and Embedding

```bash
npm test            # mock server tests (api/test) and MSW tests (web/test)
npm run api:embed   # the mock mounted inside another Node server, on port 8090
```

The mock server listens on `localhost` only, because the admin API has no authentication.

---

## Production Builds

Build the frontend configured for a specific default mode:

```bash
npm run web:build:offline   # Defaults to http://localhost:8080
npm run web:build:msw       # Defaults to in-browser MSW mocks (great for static demos)
npm run web:build:online    # Defaults to https://dummyjson.com
```

---

## Component Library Showcase

The Product Catalog page is built with [`@jayjaybeeuk/shadcn-component-library`](https://github.com/jayjaybeeuk/shadcn-component-library):

| Package | Used For |
| --- | --- |
| `@jayjaybeeuk/shadcn` | Cards, Metrics, IndicatorCard, IndicatorStatus, Tabs, Dialogs, Select, Alerts, Empty state, Skeletons, Toaster |
| `@jayjaybeeuk/shadcn-theming` | `DefaultThemeProvider` with all 9 planet themes (`mercury`–`pluto`) + light/dark mode |
| `@jayjaybeeuk/number` | `formatCurrency` and `formatNumber` for pricing, discounts, ratings, and inventory KPIs |
| `@jayjaybeeuk/ag-grid-utils` | `AgGridUtils.createOptions` powering the sortable/filterable AG Grid catalog tab |
| `@jayjaybeeuk/highcharts-utils` | `column.default.createOptions` powering the category price & inventory charts |
| `@jayjaybeeuk/deep-merge` | Merging AG Grid options cleanly |
| `@jayjaybeeuk/types` | Shared `SpacingValue` design token types |

---

## License

MIT
