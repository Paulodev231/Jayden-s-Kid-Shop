"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { CATALOGUE_TAG, type Bilingual } from "@/lib/catalogue";
import { notifyNewOrder, notifyPaymentClaimed } from "@/lib/email";
import { normalizeCameroonPhone } from "@/lib/phone";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { getPublicSupabase } from "@/lib/supabase/public";

/**
 * Customer-facing Server Actions. Anyone on the internet can call these, so
 * every value is checked here, and prices only ever come from the database.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MAX_LINES = 30;

type CartInput = { variantId: string; qty: number; color: string | null }[];

function cleanCart(value: unknown): CartInput | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_LINES) return null;
  const lines: CartInput = [];
  for (const row of value) {
    const r = (row ?? {}) as Record<string, unknown>;
    if (typeof r.variantId !== "string" || !UUID.test(r.variantId)) return null;
    if (!Number.isInteger(r.qty) || (r.qty as number) < 1 || (r.qty as number) > 20) return null;
    if (r.color !== undefined && r.color !== null && (typeof r.color !== "string" || r.color.trim().length > 40)) return null;
    const color = typeof r.color === "string" && r.color.trim() ? r.color.trim() : null;
    lines.push({ variantId: r.variantId.toLowerCase(), qty: r.qty as number, color });
  }
  return lines;
}

// ------------------------------------------------------------------ quote

export type QuoteLine = {
  variantId: string;
  color: string | null;
  /** False when the item is gone, hidden, sold out, or no longer in this colour. */
  available: boolean;
  stock: number;
  price: number;
  productId: string;
  slug: string;
  name: Bilingual;
  size: Bilingual;
  image: string | null;
};

/**
 * Current price, stock and availability for the cart, straight from the
 * database (not the page cache), so the cart and checkout show the truth.
 */
export async function quoteCart(items: unknown): Promise<{ ok: true; lines: QuoteLine[] } | { ok: false }> {
  const cart = cleanCart(items);
  if (!cart) return { ok: false };
  const { data, error } = await getPublicSupabase()
    .from("product_variants")
    .select(
      // products(*): still works before the latest schema.sql (no colors column).
      "id, stock, size_options(label_fr, label_en), products(*, product_images(storage_path, position))",
    )
    .in(
      "id",
      cart.map((c) => c.variantId),
    );
  if (error) return { ok: false };

  const byId = new Map(data.map((v) => [v.id, v]));
  return {
    ok: true,
    lines: cart.map((c) => {
      const v = byId.get(c.variantId);
      const p = v?.products;
      if (!v || !p || !p.is_active || p.price === null) {
        return {
          variantId: c.variantId,
          color: c.color,
          available: false,
          stock: 0,
          price: 0,
          productId: "",
          slug: "",
          name: { fr: null, en: null },
          size: { fr: null, en: null },
          image: null,
        };
      }
      const image = [...p.product_images].sort((a, b) => a.position - b.position)[0]?.storage_path ?? null;
      const colors: string[] = Array.isArray(p.colors) ? p.colors : [];
      const colorOk = c.color ? colors.includes(c.color) : colors.length === 0;
      return {
        variantId: v.id,
        color: c.color,
        available: v.stock > 0 && colorOk,
        stock: v.stock,
        price: p.price,
        productId: p.id,
        slug: p.slug,
        name: { fr: p.name_fr, en: p.name_en },
        size: { fr: v.size_options?.label_fr ?? null, en: v.size_options?.label_en ?? null },
        image,
      };
    }),
  };
}

// ------------------------------------------------------------------ order

export type PlaceOrderError =
  | "name"
  | "phone"
  | "email"
  | "address"
  | "zone"
  | "policy"
  | "cart"
  | "stock"
  | "unavailable"
  | "color"
  | "tooMany"
  | "closed"
  | "generic";

export type PlaceOrderResult = { ok: true; token: string } | { ok: false; error: PlaceOrderError };

export async function placeOrder(input: Record<string, unknown>): Promise<PlaceOrderResult> {
  // Bots fill every field; people never see this one.
  if (typeof input.website === "string" && input.website.trim()) return { ok: false, error: "generic" };

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const locale = input.locale === "en" ? "en" : "fr";
  const name = str(input.name);
  const phone = normalizeCameroonPhone(str(input.phone));
  const email = str(input.email);
  const address = str(input.address);
  const note = str(input.note);
  const zoneId = str(input.zoneId);
  const cart = cleanCart(input.items);

  if (name.length < 2 || name.length > 100) return { ok: false, error: "name" };
  if (!phone) return { ok: false, error: "phone" };
  if (email && (email.length > 254 || !EMAIL.test(email))) return { ok: false, error: "email" };
  // A zone is optional: empty means the fee and time are agreed by phone.
  if (zoneId && !UUID.test(zoneId)) return { ok: false, error: "zone" };
  if (address.length < 3 || address.length > 500) return { ok: false, error: "address" };
  if (note.length > 1000) return { ok: false, error: "generic" };
  if (input.policyAccepted !== true) return { ok: false, error: "policy" };
  if (!cart) return { ok: false, error: "cart" };

  const db = getAdminSupabase();

  // Orders only open once the owner has set a Mobile Money number.
  const { data: settings } = await db
    .from("store_settings")
    .select("mtn_momo_number, orange_money_number")
    .eq("id", true)
    .maybeSingle();
  if (!settings?.mtn_momo_number && !settings?.orange_money_number) return { ok: false, error: "closed" };

  // Unpaid orders hold stock. Stop one number from reserving everything.
  await db.rpc("expire_unpaid_orders");
  const { count } = await db
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("customer_phone", phone)
    .eq("status", "awaiting_payment");
  if ((count ?? 0) >= 3) return { ok: false, error: "tooMany" };

  const { data, error } = await db.rpc("create_order", {
    p_locale: locale,
    p_customer_name: name,
    p_customer_phone: phone,
    p_customer_email: email || "",
    // NULL = no zone (the generated type doesn't know the SQL allows it).
    p_delivery_zone_id: (zoneId || null) as string,
    p_delivery_address: address,
    p_note: note || "",
    p_items: cart.map((c) => ({ variant_id: c.variantId, quantity: c.qty, color: c.color })),
    p_returns_policy_accepted: true,
  });

  if (error) {
    const m = error.message ?? "";
    if (m.startsWith("out_of_stock")) return { ok: false, error: "stock" };
    if (m.startsWith("unavailable")) return { ok: false, error: "unavailable" };
    if (m.startsWith("invalid_color")) return { ok: false, error: "color" };
    if (m.includes("invalid_delivery_zone")) return { ok: false, error: "zone" };
    if (m.includes("empty_cart") || m.includes("invalid_quantity")) return { ok: false, error: "cart" };
    console.error("[order] create_order failed", error.code, m);
    return { ok: false, error: "generic" };
  }

  const order = data as { id: string; access_token: string };
  // Stock changed: refresh the shop's cached catalogue.
  updateTag(CATALOGUE_TAG);
  after(() => notifyNewOrder(order.id));
  return { ok: true, token: order.access_token };
}

// ------------------------------------------------------------------ claim

export type ClaimResult = { ok: true } | { ok: false; error: "notFound" | "notAwaiting" | "generic" };

/** "I have sent the payment": flags the order for the owner to check. */
export async function claimPayment(token: unknown): Promise<ClaimResult> {
  if (typeof token !== "string" || !TOKEN.test(token)) return { ok: false, error: "notFound" };
  const db = getAdminSupabase();
  await db.rpc("expire_unpaid_orders");
  const { data, error } = await db
    .from("orders")
    .update({ status: "payment_claimed" })
    .eq("access_token", token)
    .eq("status", "awaiting_payment")
    .select("id");
  if (error) {
    console.error("[order] claim failed", error.code, error.message);
    return { ok: false, error: "generic" };
  }
  if (!data.length) return { ok: false, error: "notAwaiting" };
  after(() => notifyPaymentClaimed(data[0].id));
  return { ok: true };
}
