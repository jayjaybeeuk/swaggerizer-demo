// A stateful journey: an order you POST shows up in the next GET. "Reset all" clears it.
import type { CustomHandlers } from "swaggerizer/config";

interface OrderRecord {
  id: string;
  productId: number;
  quantity: number;
  status: string;
  note: string | null;
}

export const orderHandlers: CustomHandlers = {
  listOrders: ({ operation, store, json }) => {
    const seeded = (operation.responses
      .find((r) => r.code === "200")
      ?.examples.find((e) => e.name === "recentOrders")?.value ?? []) as OrderRecord[];
    const placed = (store.get("placedOrders") as OrderRecord[] | undefined) ?? [];
    return json([...placed, ...seeded]);
  },
  createOrder: ({ body, store, json }) => {
    const request = (body ?? {}) as Partial<OrderRecord>;
    const placed = (store.get("placedOrders") as OrderRecord[] | undefined) ?? [];
    const order: OrderRecord = {
      id: `ORD-${1003 + placed.length}`,
      productId: request.productId ?? 1,
      quantity: request.quantity ?? 1,
      status: "processing",
      note: request.note ?? null,
    };
    store.set("placedOrders", [order, ...placed]);
    return json(order, 201);
  },
};
