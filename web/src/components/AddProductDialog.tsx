import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@jayjaybeeuk/shadcn";
import { AlertCircle, Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { products as productsApi } from "../api";
import type { Category, Product } from "../api/products/model";

interface AddProductDialogProps {
  categories: Category[];
  onCreated: (product: Product) => void;
}

export function AddProductDialog({ categories, onCreated }: AddProductDialogProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("laptops");
  const [price, setPrice] = useState("149.99");
  const [stock, setStock] = useState("25");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await productsApi.createProduct({
        title,
        brand: brand || undefined,
        category,
        price: Number(price),
        stock: Number(stock),
        sku: sku || undefined,
        description: description || undefined,
      });

      if (res.status === 201) {
        toast.success(`Created "${res.data.title}" (ID #${res.data.id})`);
        onCreated(res.data);
        setOpen(false);
        setTitle("");
        setBrand("");
        setSku("");
        setDescription("");
      } else {
        const message = res.data?.message || `Server returned HTTP ${res.status}`;
        setError(`HTTP ${res.status}: ${message}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network request failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 size-4" />
          Add Product
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Product</DialogTitle>
          <DialogDescription>
            Calls generated <code>products.createProduct()</code> (<code>POST /products/add</code>).
            Try switching <code>POST /products/add</code> to <code>400</code> or <code>422</code> in Swaggerizer!
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Could not create product</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="prod-title">Title *</Label>
            <Input
              id="prod-title"
              placeholder="e.g. Quantum Desk Lamp"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="prod-category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="prod-category">
                  <SelectValue placeholder="Choose category" />
                </SelectTrigger>
                <SelectContent>
                  {(categories.length > 0
                    ? categories
                    : [
                        { slug: "laptops", name: "Laptops" },
                        { slug: "smartphones", name: "Smartphones" },
                        { slug: "mobile-accessories", name: "Mobile Accessories" },
                        { slug: "furniture", name: "Furniture" },
                        { slug: "fragrances", name: "Fragrances" },
                        { slug: "beauty", name: "Beauty" },
                      ]
                  ).map((cat) => (
                    <SelectItem key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-brand">Brand</Label>
              <Input
                id="prod-brand"
                placeholder="e.g. Fjord Home"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prod-price">Price (USD) *</Label>
              <Input
                id="prod-price"
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-stock">Stock</Label>
              <Input
                id="prod-stock"
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-sku">SKU</Label>
              <Input
                id="prod-sku"
                placeholder="FRN-001"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-desc">Description</Label>
            <Textarea
              id="prod-desc"
              rows={3}
              placeholder="Short product summary..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Create Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
