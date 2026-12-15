"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setOrderStatus } from "@/app/admin/order-actions";
import { Button, ErrorNote, NETWORK_ERROR, Sheet } from "@/components/admin/ui";
import type { OrderStatus } from "@/lib/order-status";
import { useSafeAction } from "@/lib/use-safe-action";

type Step = { to: OrderStatus; label: string; variant: "primary" | "secondary" };

const NEXT: Partial<Record<OrderStatus, Step[]>> = {
  payment_claimed: [
    { to: "paid", label: "Money received: mark as paid", variant: "primary" },
    { to: "awaiting_payment", label: "Not received yet", variant: "secondary" },
  ],
  awaiting_payment: [{ to: "paid", label: "Money received: mark as paid", variant: "primary" }],
  paid: [{ to: "shipped", label: "Mark as sent for delivery", variant: "primary" }],
  shipped: [{ to: "delivered", label: "Mark as delivered", variant: "primary" }],
};

export function OrderActions({ id, status, total }: { id: string; status: OrderStatus; total: string }) {
  const router = useRouter();
  const action = useSafeAction(setOrderStatus);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Step | null>(null);
  const canCancel = status === "awaiting_payment" || status === "payment_claimed" || status === "paid";
  const steps = NEXT[status] ?? [];

  async function go(to: OrderStatus) {
    setError(null);
    const result = await action.run(id, status, to);
    if (!result) return setError(NETWORK_ERROR);
    if (!result.ok) setError(result.error);
    setConfirm(null);
    router.refresh();
  }

  if (!steps.length && !canCancel) return null;

  return (
    <div className="flex flex-col gap-2">
      <ErrorNote>{error}</ErrorNote>
      {steps.map((s) => (
        <Button
          key={s.to}
          variant={s.variant}
          className="min-h-13"
          disabled={action.pending}
          onClick={() => (s.to === "paid" ? setConfirm(s) : go(s.to))}
        >
          {s.label}
        </Button>
      ))}
      {canCancel ? (
        <Button
          variant="ghost"
          className="text-pink-700"
          disabled={action.pending}
          onClick={() => setConfirm({ to: "cancelled", label: "Cancel order", variant: "secondary" })}
        >
          Cancel order
        </Button>
      ) : null}

      <Sheet
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.to === "paid" ? "Mark as paid?" : "Cancel this order?"}
      >
        <div className="flex flex-col gap-4">
          {confirm?.to === "paid" ? (
            <p className="text-[15px]">
              Only if <span className="font-extrabold">{total}</span> has arrived in your Mobile Money account. The customer
              will see “Payment received”.
            </p>
          ) : (
            <p className="text-[15px]">
              The items go back in stock and the customer sees the order as cancelled.
              {status === "paid" ? " They have already paid: arrange the money with them directly." : ""}
            </p>
          )}
          <Button
            variant={confirm?.to === "cancelled" ? "danger" : "primary"}
            className="min-h-13"
            disabled={action.pending}
            onClick={() => confirm && go(confirm.to)}
          >
            {action.pending ? "Saving…" : confirm?.to === "paid" ? "Yes, money received" : "Yes, cancel the order"}
          </Button>
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            Go back
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
