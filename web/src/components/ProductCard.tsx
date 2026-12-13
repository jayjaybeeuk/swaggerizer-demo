import { formatCurrency, formatNumber } from "@jayjaybeeuk/number";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  IndicatorStatus,
} from "@jayjaybeeuk/shadcn";
import { Eye, Package, Star } from "lucide-react";
import { useState } from "react";
import type { Product } from "../api/products/model";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function getStockStatus(product: Product): {
  status: "success" | "warning" | "error";
  label: string;
} {
  const stock = product.stock ?? 0;
  if (stock === 0 || product.availabilityStatus === "Out of Stock") {
    return { status: "error", label: "Out of Stock" };
  }
  if (stock <= 8 || product.availabilityStatus === "Low Stock") {
    return { status: "warning", label: `Low Stock (${formatNumber(stock)})` };
  }
  return { status: "success", label: `In Stock (${formatNumber(stock)})` };
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const stockInfo = getStockStatus(product);
  const hasDiscount = (product.discountPercentage ?? 0) >= 5;
  const discountedPrice = hasDiscount
    ? product.price * (1 - (product.discountPercentage ?? 0) / 100)
    : product.price;

  return (
    <Card className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative flex h-44 items-center justify-center overflow-hidden bg-muted/40 p-4">
        {product.thumbnail && !imgError ? (
          <img
            src={product.thumbnail}
            alt={product.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full max-h-36 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Package className="size-10 opacity-40" />
            <span className="text-xs">{product.category}</span>
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="capitalize">
            {product.category.replace(/-/g, " ")}
          </Badge>
        </div>
        {hasDiscount && (
          <Badge variant="destructive" className="absolute top-2.5 right-2.5">
            -{formatNumber(product.discountPercentage ?? 0, "USD", { maximumFractionDigits: 0 })}%
          </Badge>
        )}
      </div>

      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="line-clamp-1 text-base">{product.title}</CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              {product.brand || "Catalog"} {product.sku ? `· ${product.sku}` : ""}
            </CardDescription>
          </div>
          {product.rating !== undefined && (
            <div className="flex shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {formatNumber(product.rating, "USD", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-3">
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {product.description || "No product description provided."}
        </p>
        <div className="mt-3">
          <IndicatorStatus status={stockInfo.status} label={stockInfo.label} />
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t pt-3">
        <div className="flex flex-col">
          <span className="text-lg font-bold tracking-tight">
            {formatCurrency(discountedPrice, "USD")}
          </span>
          {hasDiscount && (
            <span className="text-xs text-muted-foreground line-through">
              {formatCurrency(product.price, "USD")}
            </span>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={() => onSelect(product)}>
          <Eye className="mr-1.5 size-3.5" />
          Details
        </Button>
      </CardFooter>
    </Card>
  );
}
