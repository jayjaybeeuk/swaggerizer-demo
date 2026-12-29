import { formatCurrency, formatNumber } from "@jayjaybeeuk/number";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Input,
  Metric,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Toaster,
} from "@jayjaybeeuk/shadcn";
import { DefaultThemeProvider } from "@jayjaybeeuk/shadcn-theming/app";
import type { SpacingValue } from "@jayjaybeeuk/types";
import {
  AlertCircle,
  BarChart3,
  FlaskConical,
  Truck,
  LayoutGrid,
  Braces,
  Moon,
  PackageOpen,
  RefreshCw,
  Search,
  Sun,
  Table2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { products as productsApi } from "./api";
import type {
  Category,
  ListProductsOrder,
  ListProductsSortBy,
  Product,
} from "./api/products/model";
import { AddProductDialog } from "./components/AddProductDialog";
import { CategoryAnalyticsChart } from "./components/CategoryAnalyticsChart";
import { ModeBanner } from "./components/ModeBanner";
import { OrdersPanel } from "./components/OrdersPanel";
import { Playground } from "./components/Playground";
import { ProductCard } from "./components/ProductCard";
import { ProductDetailDialog } from "./components/ProductDetailDialog";
import { ProductGrid } from "./components/ProductGrid";
import { API_MODE, type ApiMode, getApiMode, setApiMode } from "./lib/api-mutator";
import { getMswMocks, startMswMode, stopMswMode } from "./lib/msw-runtime";

const PLANET_THEMES = [
  { slug: "default", label: "Default" },
  { slug: "mercury", label: "Mercury" },
  { slug: "venus", label: "Venus" },
  { slug: "earth", label: "Earth" },
  { slug: "mars", label: "Mars" },
  { slug: "jupiter", label: "Jupiter" },
  { slug: "saturn", label: "Saturn" },
  { slug: "uranus", label: "Uranus" },
  { slug: "neptune", label: "Neptune" },
  { slug: "pluto", label: "Pluto" },
] as const;

type PlanetSlug = (typeof PLANET_THEMES)[number]["slug"];

const VIEW_TAB = {
  cards: "cards",
  grid: "grid",
  analytics: "analytics",
  orders: "orders",
  playground: "playground",
} as const;

const SECTION_GAP: SpacingValue = 6;

export default function App({ mswStartFailed = false }: { mswStartFailed?: boolean }) {
  const [apiMode, setLocalApiMode] = useState<ApiMode>(() => getApiMode());
  const [planet, setPlanet] = useState<PlanetSlug>("mercury");
  const [darkMode, setDarkMode] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [sortBy, setSortBy] = useState<ListProductsSortBy | "none">("none");
  const [order, setOrder] = useState<ListProductsOrder>("asc");
  const [activeTab, setActiveTab] = useState<string>(VIEW_TAB.cards);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      const res = await productsApi.listCategories();
      if (res.status === 200 && Array.isArray(res.data)) {
        setCategories(res.data);
      }
    } catch {
      // Categories are non-fatal; product listing error banner handles connectivity errors.
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeSearch.trim()) {
        const res = await productsApi.searchProducts({ q: activeSearch.trim(), limit: 30 });
        if (res.status === 200) {
          setProducts(res.data.products ?? []);
          setTotal(res.data.total ?? res.data.products?.length ?? 0);
        } else {
          setProducts([]);
          setTotal(0);
          setError(res.data?.message || `Search failed with HTTP ${res.status}`);
        }
      } else if (selectedCategory !== "all") {
        const res = await productsApi.listProductsByCategory(selectedCategory, { limit: 30 });
        if (res.status === 200) {
          setProducts(res.data.products ?? []);
          setTotal(res.data.total ?? res.data.products?.length ?? 0);
        } else {
          setProducts([]);
          setTotal(0);
          setError(res.data?.message || `Category request failed with HTTP ${res.status}`);
        }
      } else {
        const res = await productsApi.listProducts({
          limit: 30,
          ...(sortBy !== "none" ? { sortBy, order } : {}),
        });
        if (res.status === 200) {
          setProducts(res.data.products ?? []);
          setTotal(res.data.total ?? res.data.products?.length ?? 0);
        } else {
          setProducts([]);
          setTotal(0);
          setError(res.data?.message || `Catalog request failed with HTTP ${res.status}`);
        }
      }
    } catch (err) {
      setProducts([]);
      setTotal(0);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the API server."
      );
    } finally {
      setLoading(false);
    }
  }, [activeSearch, selectedCategory, sortBy, order]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories, apiMode]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts, apiMode]);

  // Reload when the debug menu (or a followed admin page) switches a scenario.
  useEffect(() => {
    if (apiMode !== API_MODE.msw) return;
    return getMswMocks()?.subscribe(() => {
      loadCategories();
      loadProducts();
    });
  }, [apiMode, loadCategories, loadProducts]);

  // Tell the user when the browser mocks could not start.
  useEffect(() => {
    if (mswStartFailed) {
      toast.error("Browser mocks could not start, so the app switched to the localhost mock.", {
        id: "msw-start-failed",
        duration: Infinity,
      });
    }
  }, [mswStartFailed]);

  async function handleModeChange(nextMode: ApiMode) {
    if (nextMode === apiMode) return;

    if (nextMode === API_MODE.msw) {
      try {
        await startMswMode();
      } catch (err) {
        toast.error(
          `Could not start MSW: ${err instanceof Error ? err.message : String(err)}`
        );
        return;
      }
    } else {
      stopMswMode();
    }

    setApiMode(nextMode);
    setLocalApiMode(nextMode);
    setSelectedCategory("all");
    setSearchInput("");
    setActiveSearch("");
    toast.info(
      nextMode === API_MODE.online
        ? "Switched to Online API (DummyJSON)"
        : nextMode === API_MODE.offline
          ? "Switched to Offline Localhost API (http://localhost:8080)"
          : "Switched to Offline Browser MSW Mode"
    );
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSelectedCategory("all");
    setActiveSearch(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput("");
    setActiveSearch("");
    setSelectedCategory("all");
    setSortBy("none");
  }

  const metrics = useMemo(() => {
    const count = products.length;
    const avgPrice =
      count > 0 ? products.reduce((sum, p) => sum + p.price, 0) / count : 0;
    const totalInventoryValue = products.reduce(
      (sum, p) => sum + p.price * (p.stock ?? 0),
      0
    );
    const attentionCount = products.filter(
      (p) => (p.stock ?? 0) <= 8 || p.availabilityStatus === "Out of Stock"
    ).length;

    return { count, avgPrice, totalInventoryValue, attentionCount };
  }, [products]);

  return (
    <DefaultThemeProvider
      dataTheme={planet === "default" ? undefined : planet}
      className={darkMode ? "dark" : ""}
    >
      <div className="min-h-screen bg-background text-foreground">
        <Toaster richColors position="bottom-left" />

        {/* Header */}
        <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/75">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Braces className="size-7 text-primary" aria-hidden="true" />
              <Separator orientation="vertical" className="h-6" />
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tracking-tight sm:text-base">
                    Swaggerizer Product Catalog
                  </span>
                  <Badge variant="outline" className="hidden font-mono text-[11px] sm:inline-flex">
                    OpenAPI 3.0 · 3.1 · Swagger 2.0
                  </Badge>
                </div>
                <span className="hidden text-xs text-muted-foreground md:inline">
                  Powered by swaggerizer &amp; @jayjaybeeuk/shadcn-component-library
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Select
                value={planet}
                onValueChange={(v) => setPlanet(v as PlanetSlug)}
              >
                <SelectTrigger className="h-8 w-[125px] text-xs" aria-label="Select brand theme">
                  <SelectValue placeholder="Theme" />
                </SelectTrigger>
                <SelectContent>
                  {PLANET_THEMES.map((t) => (
                    <SelectItem key={t.slug} value={t.slug}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                size="icon"
                variant="outline"
                className="size-8"
                aria-label="Toggle dark mode"
                onClick={() => setDarkMode((d) => !d)}
              >
                {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
          style={{ display: "flex", flexDirection: "column", gap: `${Number(SECTION_GAP) * 4}px` }}
        >
          {/* Connection & Scenario Control Banner */}
          <ModeBanner
            mode={apiMode}
            onModeChange={handleModeChange}
            onRefresh={() => {
              loadCategories();
              loadProducts();
            }}
          />

          {/* KPI Metrics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric
              value={formatNumber(metrics.count, "USD")}
              label="Shown Products"
              change={`${formatNumber(total, "USD")} total`}
            />
            <Metric
              value={formatCurrency(metrics.avgPrice, "USD")}
              label="Average Unit Price"
            />
            <Metric
              value={formatCurrency(metrics.totalInventoryValue, "USD", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
              label="Inventory Value"
            />
            <Metric
              value={formatNumber(metrics.attentionCount, "USD")}
              label="Low / Out of Stock"
              change={metrics.attentionCount > 0 ? "Needs restock" : "Healthy"}
              changeTrend={metrics.attentionCount > 0 ? "down" : "up"}
            />
          </section>

          {/* Toolbar: Search, Sort, Add Product */}
          <section className="flex flex-col gap-3 rounded-lg border bg-card p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search products via GET /products/search?q=..."
                    className="pl-9"
                  />
                </div>
                <Button type="submit" size="sm" variant="secondary">
                  Search
                </Button>
                {(activeSearch || selectedCategory !== "all" || sortBy !== "none") && (
                  <Button type="button" size="sm" variant="ghost" onClick={clearFilters}>
                    <X className="mr-1 size-3.5" />
                    Reset
                  </Button>
                )}
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={sortBy}
                  onValueChange={(v) => setSortBy(v as ListProductsSortBy | "none")}
                  disabled={Boolean(activeSearch) || selectedCategory !== "all"}
                >
                  <SelectTrigger className="h-9 w-[150px] text-xs">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Default order</SelectItem>
                    <SelectItem value="price">Sort by Price</SelectItem>
                    <SelectItem value="rating">Sort by Rating</SelectItem>
                    <SelectItem value="stock">Sort by Stock</SelectItem>
                    <SelectItem value="title">Sort by Title</SelectItem>
                  </SelectContent>
                </Select>

                {sortBy !== "none" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOrder((o) => (o === "asc" ? "desc" : "asc"))}
                  >
                    {order === "asc" ? "Asc ↑" : "Desc ↓"}
                  </Button>
                )}

                <Button size="sm" variant="outline" onClick={loadProducts} disabled={loading}>
                  <RefreshCw className={`mr-1.5 size-3.5 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>

                <AddProductDialog
                  categories={categories}
                  onCreated={(created) => {
                    if (apiMode === API_MODE.online) {
                      setProducts((prev) => [created, ...prev]);
                      setTotal((t) => t + 1);
                    } else {
                      loadProducts();
                    }
                  }}
                />
              </div>
            </div>

            {/* Category filter pills */}
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Button
                  size="sm"
                  variant={selectedCategory === "all" && !activeSearch ? "default" : "outline"}
                  className="h-7 rounded-full px-3 text-xs"
                  onClick={() => {
                    setSelectedCategory("all");
                    setActiveSearch("");
                    setSearchInput("");
                  }}
                >
                  All Categories
                </Button>
                {categories.slice(0, 10).map((cat) => (
                  <Button
                    key={cat.slug}
                    size="sm"
                    variant={selectedCategory === cat.slug ? "default" : "outline"}
                    className="h-7 rounded-full px-3 text-xs"
                    onClick={() => {
                      setActiveSearch("");
                      setSearchInput("");
                      setSelectedCategory(cat.slug);
                    }}
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            )}
          </section>

          {/* Error State */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>API Request Failed</AlertTitle>
              <AlertDescription className="mt-2 flex flex-col gap-3">
                <p>{error}</p>
                {apiMode === API_MODE.offline && (
                  <p className="text-xs opacity-90">
                    Tip: Make sure the separate offline API is running with{" "}
                    <code className="rounded bg-background/20 px-1 py-0.5">npm run api:serve</code>{" "}
                    (on <code>http://localhost:8080</code>), or switch to{" "}
                    <strong>Offline (Browser MSW)</strong> or <strong>Online (DummyJSON)</strong> above.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={loadProducts}>
                    <RefreshCw className="mr-1.5 size-3.5" />
                    Retry
                  </Button>
                  {apiMode === API_MODE.offline && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleModeChange(API_MODE.msw)}
                    >
                      Use In-Browser MSW Instead
                    </Button>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Product Views: Cards, AG Grid, Highcharts */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TabsList>
                <TabsTrigger value={VIEW_TAB.cards} className="gap-1.5">
                  <LayoutGrid className="size-4" />
                  Catalog Cards
                </TabsTrigger>
                <TabsTrigger value={VIEW_TAB.grid} className="gap-1.5">
                  <Table2 className="size-4" />
                  AG Grid Table
                </TabsTrigger>
                <TabsTrigger value={VIEW_TAB.analytics} className="gap-1.5">
                  <BarChart3 className="size-4" />
                  Highcharts Analytics
                </TabsTrigger>
                <TabsTrigger value={VIEW_TAB.orders} className="gap-1.5">
                  <Truck className="size-4" />
                  Orders &amp; Inventory
                </TabsTrigger>
                <TabsTrigger value={VIEW_TAB.playground} className="gap-1.5">
                  <FlaskConical className="size-4" />
                  Playground
                </TabsTrigger>
              </TabsList>

              <span className="text-xs text-muted-foreground">
                Showing {products.length} of {total} product{total === 1 ? "" : "s"}
                {activeSearch ? ` matching "${activeSearch}"` : ""}
              </span>
            </div>

            <TabsContent value={VIEW_TAB.orders} className="mt-0">
              <OrdersPanel mode={apiMode} />
            </TabsContent>

            <TabsContent value={VIEW_TAB.playground} className="mt-0">
              <Playground mode={apiMode} />
            </TabsContent>

            {activeTab === VIEW_TAB.orders || activeTab === VIEW_TAB.playground ? null : loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="space-y-3 rounded-lg border p-4">
                    <Skeleton className="h-36 w-full rounded-md" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-8 w-1/2" />
                  </div>
                ))}
              </div>
            ) : !error && products.length === 0 ? (
              <Empty className="border bg-card py-14">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <PackageOpen className="size-6" />
                  </EmptyMedia>
                  <EmptyTitle>No products found</EmptyTitle>
                  <EmptyDescription>
                    {activeSearch
                      ? `No products matched "${activeSearch}".`
                      : "The API returned an empty catalog (try switching the Swaggerizer scenario back to Default Catalog)."}
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters &amp; reload
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <>
                <TabsContent value={VIEW_TAB.cards} className="mt-0">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {products.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onSelect={setSelectedProduct}
                      />
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value={VIEW_TAB.grid} className="mt-0">
                  <ProductGrid
                    products={products}
                    darkMode={darkMode}
                    onSelect={setSelectedProduct}
                  />
                </TabsContent>

                <TabsContent value={VIEW_TAB.analytics} className="mt-0">
                  <CategoryAnalyticsChart products={products} darkMode={darkMode} />
                </TabsContent>
              </>
            )}
          </Tabs>
        </main>

        {/* Product Detail Modal */}
        <ProductDetailDialog
          productId={selectedProduct?.id ?? null}
          fallbackProduct={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      </div>
    </DefaultThemeProvider>
  );
}
