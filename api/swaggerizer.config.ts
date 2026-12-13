import { defineConfig } from "swaggerizer/config";

interface ProductRecord {
  id: number;
  title: string;
  description?: string;
  category: string;
  price: number;
  discountPercentage?: number;
  rating?: number;
  stock?: number;
  tags?: string[];
  brand?: string;
  sku?: string;
  availabilityStatus?: string;
  shippingInformation?: string;
  thumbnail?: string;
  images?: string[];
}

function getDefaultProducts(operation: {
  responses: Array<{ code: string; examples: Array<{ name: string; value: unknown }> }>;
}): ProductRecord[] {
  const catalog = operation.responses
    .find((r) => r.code === "200")
    ?.examples.find((e) => e.name === "catalog")?.value as
    | { products?: ProductRecord[] }
    | undefined;
  return catalog?.products ?? [];
}

function getAllProducts(
  store: Map<string, unknown>,
  fallback: ProductRecord[]
): ProductRecord[] {
  const created = (store.get("createdProducts") as ProductRecord[] | undefined) ?? [];
  return [...created, ...fallback];
}

export default defineConfig({
  port: 8080,
  stateFile: ".swaggerizer/state.json",
  validate: "warn",
  output: "../web/src/api",
  client: "fetch",
  specs: {
    products: {
      file: "specs/products.yaml",
      proxy: "https://dummyjson.com",
      orval: {
        override: {
          mutator: {
            path: "../web/src/lib/api-mutator.ts",
            name: "apiFetch",
          },
        },
      },
      handlers: {
        listProducts: ({ operation, query, store, json }) => {
          const base = getDefaultProducts(operation);
          store.set("catalogSnapshot", base);
          let items = getAllProducts(store, base);

          const sortBy = query.get("sortBy");
          const order = query.get("order") === "desc" ? -1 : 1;
          if (sortBy === "price" || sortBy === "rating" || sortBy === "stock") {
            items = [...items].sort((a, b) => ((a[sortBy] ?? 0) - (b[sortBy] ?? 0)) * order);
          } else if (sortBy === "title") {
            items = [...items].sort((a, b) => a.title.localeCompare(b.title) * order);
          }

          const skip = Number(query.get("skip") ?? 0);
          const limit = Number(query.get("limit") ?? 30);
          const sliced = items.slice(skip, skip + limit);
          return json({ products: sliced, total: items.length, skip, limit });
        },

        listProductsByCategory: ({ params, query, store, json }) => {
          const category = (params.category ?? "").toLowerCase();
          const created = (store.get("createdProducts") as ProductRecord[] | undefined) ?? [];
          const cachedCatalog = (store.get("catalogSnapshot") as ProductRecord[] | undefined) ?? [];
          const pool = [...created, ...cachedCatalog];
          if (pool.length === 0) {
            return undefined;
          }
          const matches = pool.filter((p) => p.category.toLowerCase() === category);
          const limit = Number(query.get("limit") ?? 30);
          return json({ products: matches.slice(0, limit), total: matches.length, skip: 0, limit });
        },

        getProduct: ({ params, store, json }) => {
          const id = Number(params.id);
          const created = (store.get("createdProducts") as ProductRecord[] | undefined) ?? [];
          const cachedCatalog = (store.get("catalogSnapshot") as ProductRecord[] | undefined) ?? [];
          const pool = [...created, ...cachedCatalog];
          const found = pool.find((p) => p.id === id);
          if (found) {
            return json(found);
          }
          if (pool.length > 0) {
            return json({ message: `Product with id '${params.id}' not found.` }, 404);
          }
          return undefined;
        },

        searchProducts: ({ query, store, json }) => {
          const q = (query.get("q") ?? "").trim().toLowerCase();
          if (!q) {
            return json({ message: "Query parameter 'q' is required and must not be empty." }, 400);
          }
          const created = (store.get("createdProducts") as ProductRecord[] | undefined) ?? [];
          const cachedCatalog = (store.get("catalogSnapshot") as ProductRecord[] | undefined) ?? [];
          const pool = [...created, ...cachedCatalog];
          if (pool.length === 0) {
            return undefined;
          }
          const matches = pool.filter(
            (p) =>
              p.title.toLowerCase().includes(q) ||
              (p.description ?? "").toLowerCase().includes(q) ||
              (p.brand ?? "").toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q)
          );
          return json({ products: matches, total: matches.length, skip: 0, limit: 30 });
        },

        createProduct: ({ body, store, json }) => {
          const payload = (body ?? {}) as Partial<ProductRecord>;
          if (!payload.title || payload.title.trim().length < 2) {
            return json({ message: "Product title is required (at least 2 characters)." }, 400);
          }
          if (typeof payload.price !== "number" || payload.price <= 0) {
            return json({ message: "Product price must be greater than zero." }, 400);
          }
          const created = (store.get("createdProducts") as ProductRecord[] | undefined) ?? [];
          const newProduct: ProductRecord = {
            id: 195 + created.length,
            title: payload.title.trim(),
            description:
              payload.description?.trim() || "Added via the Swaggerizer demo product form.",
            category: payload.category || "furniture",
            price: payload.price,
            discountPercentage: payload.discountPercentage ?? 0,
            rating: 5.0,
            stock: payload.stock ?? 20,
            brand: payload.brand?.trim() || "Demo Brand",
            sku: payload.sku?.trim() || `DEMO-${195 + created.length}`,
            availabilityStatus: (payload.stock ?? 20) === 0 ? "Out of Stock" : (payload.stock ?? 20) <= 6 ? "Low Stock" : "In Stock",
            shippingInformation: "Ships in 1-2 business days",
            thumbnail:
              "https://cdn.dummyjson.com/product-images/furniture/wooden-bathroom-sink-with-mirror/thumbnail.webp",
            images: [],
          };
          store.set("createdProducts", [newProduct, ...created]);
          return json(newProduct, 201);
        },
      },
    },
  },
});
