import { Alert, AlertDescription, AlertTitle, Badge, Button, Input } from "@jayjaybeeuk/shadcn";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { inventory, orders } from "../api";
import type { StockLevel } from "../api/inventory/model";
import type { Order } from "../api/orders/model";
import { API_MODE, type ApiMode } from "../lib/api-mutator";
import { getMswMocks } from "../lib/msw-runtime";

export function OrdersPanel({ mode }: { mode: ApiMode }) {
  const [orderList, setOrderList] = useState<Order[]>([]);
  const [stock, setStock] = useState<StockLevel[]>([]);
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (mode === API_MODE.online) return;
    setError(null);
    try {
      const [orderRes, stockRes] = await Promise.all([
        orders.listOrders(),
        inventory.listInventory(),
      ]);
      if (orderRes.status === 200) setOrderList(orderRes.data);
      else setError(orderRes.data.message);
      if (stockRes.status === 200) {
        setStock(stockRes.data);
      } else {
        setStock([]);
        setError(`Stock request failed with HTTP ${stockRes.status}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach the API.");
    }
  }, [mode]);

  useEffect(() => {
    load();
    // Reload when the debug menu (MSW mode) switches a scenario.
    return mode === API_MODE.msw ? getMswMocks()?.subscribe(load) : undefined;
  }, [load, mode]);

  if (mode === API_MODE.online) {
    return (
      <Alert>
        <AlertTitle>Mock-only APIs</AlertTitle>
        <AlertDescription>
          Orders and Inventory have no upstream (<code>proxy: false</code>). Switch to an offline
          mode to use them.
        </AlertDescription>
      </Alert>
    );
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await orders.createOrder({ productId: 1, quantity: Number(quantity) });
      if (res.status === 201) {
        toast.success(`Order ${res.data.id} placed`);
        load();
      } else {
        // Under `validate: "enforce"` the mock explains what was wrong.
        const body = res.data as { message?: string; error?: string; issues?: { message: string; location: string }[] };
        const issues = body.issues?.map((i) => `${i.location} ${i.message}`).join(", ");
        toast.error(issues ?? body.message ?? body.error ?? `HTTP ${res.status}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to reach the API.");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="space-y-3 rounded-lg border bg-card p-4">
        <h2 className="text-sm font-semibold">Orders · OpenAPI 3.1 · stateful handlers</h2>
        <form onSubmit={placeOrder} className="flex items-center gap-2">
          <Input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            aria-label="Quantity"
            className="w-24"
          />
          <Button type="submit" size="sm">
            Place order
          </Button>
          <span className="text-xs text-muted-foreground">
            {mode === API_MODE.offline
              ? "Quantity above 10 breaks the contract."
              : "Browser mocks do not validate requests."}
          </span>
        </form>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <ul className="divide-y text-sm">
          {orderList.map((order) => (
            <li key={order.id} className="flex items-center justify-between gap-2 py-2">
              <span className="font-mono">{order.id}</span>
              <span>
                Product {order.productId} × {order.quantity}
              </span>
              <Badge variant="outline">{order.status}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-lg border bg-card p-4">
        <h2 className="text-sm font-semibold">Warehouse stock · Swagger 2.0</h2>
        <ul className="divide-y text-sm">
          {stock.map((level) => (
            <li key={level.sku} className="flex items-center justify-between gap-2 py-2">
              <span className="font-mono">{level.sku}</span>
              <span className="capitalize">{level.warehouse}</span>
              <span>
                {level.onHand} on hand · {level.reserved} reserved
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
