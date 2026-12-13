import { setupWorker, type SetupWorker } from "msw/browser";
import { mountDebugMenu, type DebugMenu } from "swaggerizer/debug-menu";
import type { SwaggerizerMocks } from "swaggerizer/msw";
import { createMocks } from "../api";
import type { Product } from "../api/products/model";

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
export async function startMswMode(options?: {
  server?: string;
  onScenarioChange?: () => void;
}): Promise<{ mocks: SwaggerizerMocks; menu: DebugMenu }> {
  if (!mocksInstance) {
    mocksInstance = createMocks({
      server: options?.server,
      handlers: {
        listProducts: ({ operation, query, store, json }) => {
          const catalogExample = operation.responses
            .find((r) => r.code === "200")
            ?.examples.find((e) => e.name === "catalog")?.value as
            | { products?: Product[] }
            | undefined;
          const base = catalogExample?.products ?? [];
          store.set("catalogSnapshot", base);
          const created = (store.get("createdProducts") as Product[] | undefined) ?? [];
          let items = [...created, ...base];

          const sortBy = query.get("sortBy");
          const order = query.get("order") === "desc" ? -1 : 1;
          if (sortBy === "price" || sortBy === "rating" || sortBy === "stock") {
            items = [...items].sort((a, b) => ((a[sortBy] ?? 0) - (b[sortBy] ?? 0)) * order);
          } else if (sortBy === "title") {
            items = [...items].sort((a, b) => a.title.localeCompare(b.title) * order);
          }

          const skip = Number(query.get("skip") ?? 0);
          const limit = Number(query.get("limit") ?? 30);
          return json({
            products: items.slice(skip, skip + limit),
            total: items.length,
            skip,
            limit,
          });
        },
        listProductsByCategory: ({ params, query, store, json }) => {
          const category = (params.category ?? "").toLowerCase();
          const created = (store.get("createdProducts") as Product[] | undefined) ?? [];
          const cached = (store.get("catalogSnapshot") as Product[] | undefined) ?? [];
          const pool = [...created, ...cached];
          if (pool.length === 0) return undefined;
          const matches = pool.filter((p) => p.category.toLowerCase() === category);
          const limit = Number(query.get("limit") ?? 30);
          return json({
            products: matches.slice(0, limit),
            total: matches.length,
            skip: 0,
            limit,
          });
        },
        searchProducts: ({ query, store, json }) => {
          const q = (query.get("q") ?? "").trim().toLowerCase();
          if (!q) {
            return json({ message: "Query parameter 'q' is required." }, 400);
          }
          const created = (store.get("createdProducts") as Product[] | undefined) ?? [];
          const cached = (store.get("catalogSnapshot") as Product[] | undefined) ?? [];
          const pool = [...created, ...cached];
          if (pool.length === 0) return undefined;
          const matches = pool.filter(
            (p) =>
              p.title.toLowerCase().includes(q) ||
              (p.description ?? "").toLowerCase().includes(q) ||
              (p.brand ?? "").toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q)
          );
          return json({ products: matches, total: matches.length, skip: 0, limit: 30 });
        },
        getProduct: ({ params, store, json }) => {
          const id = Number(params.id);
          const created = (store.get("createdProducts") as Product[] | undefined) ?? [];
          const cached = (store.get("catalogSnapshot") as Product[] | undefined) ?? [];
          const pool = [...created, ...cached];
          const found = pool.find((p) => p.id === id);
          if (found) return json(found);
          if (pool.length > 0) {
            return json({ message: `Product with id '${params.id}' not found.` }, 404);
          }
          return undefined;
        },
        createProduct: ({ body, store, json }) => {
          const payload = (body ?? {}) as Partial<Product>;
          if (!payload.title || payload.title.trim().length < 2) {
            return json({ message: "Product title is required." }, 400);
          }
          if (typeof payload.price !== "number" || payload.price <= 0) {
            return json({ message: "Product price must be greater than zero." }, 400);
          }
          const created = (store.get("createdProducts") as Product[] | undefined) ?? [];
          const stock = payload.stock ?? 20;
          const newProduct: Product = {
            id: 195 + created.length,
            title: payload.title.trim(),
            description: payload.description?.trim() || "Added via the Swaggerizer demo product form.",
            category: payload.category || "furniture",
            price: payload.price,
            discountPercentage: payload.discountPercentage ?? 0,
            rating: 5.0,
            stock,
            brand: payload.brand?.trim() || "Demo Brand",
            sku: payload.sku?.trim() || `DEMO-${195 + created.length}`,
            availabilityStatus: stock === 0 ? "Out of Stock" : stock <= 6 ? "Low Stock" : "In Stock",
            shippingInformation: "Ships in 1-2 business days",
            thumbnail:
              "https://cdn.dummyjson.com/product-images/furniture/wooden-bathroom-sink-with-mirror/thumbnail.webp",
            images: [],
          };
          store.set("createdProducts", [newProduct, ...created]);
          return json(newProduct, 201);
        },
      },
    });
  }

  if (options?.onScenarioChange) {
    mocksInstance.subscribe(options.onScenarioChange);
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
