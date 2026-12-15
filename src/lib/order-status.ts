/** Order statuses as the owner sees them in the admin (English). */
export const ORDER_STATUSES = [
  "payment_claimed",
  "awaiting_payment",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  payment_claimed: "Check payment",
  awaiting_payment: "Unpaid",
  paid: "To send",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const STATUS_STYLE: Record<OrderStatus, string> = {
  payment_claimed: "bg-pink-500 text-white",
  awaiting_payment: "bg-pink-50 text-pink-700 ring-1 ring-pink-200",
  paid: "bg-blue-600 text-white",
  shipped: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  delivered: "bg-surface text-ink ring-1 ring-line",
  cancelled: "bg-surface text-ink-muted ring-1 ring-line",
};

export function isOrderStatus(v: unknown): v is OrderStatus {
  return typeof v === "string" && (ORDER_STATUSES as readonly string[]).includes(v);
}
