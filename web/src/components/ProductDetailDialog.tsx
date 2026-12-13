import { formatCurrency, formatNumber } from "@jayjaybeeuk/number";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  IndicatorStatus,
  Separator,
  Skeleton,
} from "@jayjaybeeuk/shadcn";
import { AlertCircle, Package, RefreshCw, ShieldCheck, Star, Truck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { products as productsApi } from "../api";
import type { Product } from "../api/products/model";
import { getStockStatus } from "./ProductCard";

interface ProductDetailDialogProps {
  productId: number | null;
  fallbackProduct: Product | null;
  onClose: () => void;
}

export function ProductDetailDialog({
  productId,
  fallbackProduct,
  onClose,
}: ProductDetailDialogProps) {
  const [detail, setDetail] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await productsApi.getProduct(id);
      if (res.status === 200) {
        setDetail(res.data);
      } else {
        setDetail(null);
        setError(res.data?.message || `Request failed with HTTP ${res.status}`);
      }
    } catch (err) {
      setDetail(null);
      setError(err instanceof Error ? err.message : "Network error loading product detail");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (productId !== null) {
      loadDetail(productId);
    } else {
      setDetail(null);
      setError(null);
    }
  }, [productId, loadDetail]);

  const active = detail ?? (!error && !loading ? fallbackProduct : null);
  const stockInfo = active ? getStockStatus(active) : null;

  return (
    <Dialog open={productId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {loading ? "Loading product…" : active?.title ?? `Product #${productId}`}
          </DialogTitle>
          <DialogDescription>
            Fetched via generated <code>products.getProduct({productId})</code> (`GET /products/&#123;id&#125;`)
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="space-y-4 py-4">
            <Skeleton className="h-44 w-full rounded-lg" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>GET /products/{productId} returned an error</AlertTitle>
            <AlertDescription className="mt-1 flex flex-col gap-3">
              <span>{error}</span>
              {productId !== null && (
                <div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loadDetail(productId)}
                  >
                    <RefreshCw className="mr-1.5 size-3.5" />
                    Retry request
                  </Button>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        {!loading && !error && active && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="flex h-52 items-center justify-center rounded-lg bg-muted/40 p-4">
                {active.thumbnail ? (
                  <img
                    src={active.thumbnail}
                    alt={active.title}
                    className="max-h-44 w-auto object-contain"
                  />
                ) : (
                  <Package className="size-12 text-muted-foreground opacity-40" />
                )}
              </div>

              <div className="flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="capitalize">
                      {active.category.replace(/-/g, " ")}
                    </Badge>
                    {active.brand && <Badge variant="outline">{active.brand}</Badge>}
                    {active.sku && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {active.sku}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="text-2xl font-bold">
                      {formatCurrency(active.price, "USD")}
                    </span>
                    {(active.discountPercentage ?? 0) > 0 && (
                      <Badge variant="destructive">
                        -{formatNumber(active.discountPercentage ?? 0, "USD", { maximumFractionDigits: 1 })}% off
                      </Badge>
                    )}
                  </div>

                  {active.rating !== undefined && (
                    <div className="flex items-center gap-1.5 text-sm">
                      <Star className="size-4 fill-amber-400 text-amber-400" />
                      <span className="font-medium">
                        {formatNumber(active.rating, "USD", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-muted-foreground">/ 5.0</span>
                    </div>
                  )}

                  {stockInfo && (
                    <IndicatorStatus status={stockInfo.status} label={stockInfo.label} />
                  )}
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground">
                  {active.shippingInformation && (
                    <div className="flex items-center gap-1.5">
                      <Truck className="size-3.5" />
                      <span>{active.shippingInformation}</span>
                    </div>
                  )}
                  {active.warrantyInformation && (
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="size-3.5" />
                      <span>{active.warrantyInformation}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {active.description && (
              <div>
                <h4 className="mb-1 text-sm font-semibold">Description</h4>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {active.description}
                </p>
              </div>
            )}

            {active.reviews && active.reviews.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold">
                    Customer Reviews ({active.reviews.length})
                  </h4>
                  <div className="space-y-2.5">
                    {active.reviews.map((review, index) => (
                      <div
                        key={`${review.reviewerEmail}-${index}`}
                        className="rounded-md border bg-muted/20 p-3 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{review.reviewerName}</span>
                          <span className="flex items-center gap-1 text-xs">
                            <Star className="size-3 fill-amber-400 text-amber-400" />
                            {review.rating}/5
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
