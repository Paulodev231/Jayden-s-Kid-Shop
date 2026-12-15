"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { type ActionResult, guarded } from "@/lib/admin-result";
import { requireAdmin } from "@/lib/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { notifyStatus } from "@/lib/email";
import { isOrderStatus } from "@/lib/order-status";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { InvalidInput, uuid } from "@/lib/validate";

/**
 * Moves an order to a new status. `from` is the status she was looking at:
 * if it changed in the meantime (the customer tapped "I have paid", or the
 * order expired), nothing happens and she sees the fresh state. The
 * database trigger decides which moves are allowed and restocks on cancel.
 */
export async function setOrderStatus(id: unknown, from: unknown, to: unknown): Promise<ActionResult> {
  return guarded(async () => {
    await requireAdmin();
    const orderId = uuid(id, "Order");
    if (!isOrderStatus(from) || !isOrderStatus(to)) throw new InvalidInput("Unknown status.");

    const db = getAdminSupabase();
    const { data, error } = await db
      .from("orders")
      .update(to === "cancelled" ? { status: to, cancel_reason: "admin" } : { status: to })
      .eq("id", orderId)
      .eq("status", from)
      .select("id");
    if (error) {
      if (error.message.includes("invalid_status_transition")) {
        return { ok: false, error: "That step isn't possible from the current status." };
      }
      console.error("[admin] order status", error.code, error.message);
      return { ok: false, error: "Couldn't save. Check your connection and try again." };
    }
    if (!data.length) {
      return { ok: false, error: "This order changed in the meantime. The page now shows its current state." };
    }

    if (to === "cancelled" || from === "cancelled") updateTag(CATALOGUE_TAG); // stock went back
    if (to === "paid" || to === "shipped" || to === "delivered" || to === "cancelled") {
      after(() => notifyStatus(orderId, to));
    }
    return { ok: true };
  });
}
