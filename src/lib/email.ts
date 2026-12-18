import "server-only";

import { Resend } from "resend";
import { formatDateTime } from "@/i18n/format";
import { siteUrl } from "@/lib/env";
import { emailEnabled } from "@/lib/env.server";
import { formatFCFA } from "@/lib/money";
import { formatCameroonPhone } from "@/lib/phone";
import { getAdminSupabase } from "@/lib/supabase/admin";

/**
 * Order emails. OFF unless EMAIL_ENABLED=true (and RESEND_API_KEY and
 * EMAIL_FROM are set). Every function here is best-effort: it runs after the
 * response (`after()`), never throws, and a failure never affects an order.
 *
 *   owner:    new order, payment claimed           (English, like the admin)
 *   customer: order received, paid, shipped,
 *             cancelled (only if they gave an email, in their language)
 */

type Status = "paid" | "shipped" | "delivered" | "cancelled";

function sender() {
  if (!emailEnabled()) return null;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.warn("[email] EMAIL_ENABLED is true but RESEND_API_KEY or EMAIL_FROM is missing");
    return null;
  }
  return { resend: new Resend(key), from, owner: process.env.OWNER_EMAIL || null };
}

async function loadOrder(id: string) {
  const db = getAdminSupabase();
  const [{ data: order }, { data: items }, { data: settings }] = await Promise.all([
    db.from("orders").select("*").eq("id", id).maybeSingle(),
    db.from("order_items").select("*").eq("order_id", id),
    db.from("store_settings").select("*").eq("id", true).maybeSingle(),
  ]);
  if (!order) return null;
  return { order, items: items ?? [], settings };
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#fbf7f9;font-family:Arial,sans-serif;color:#1f2430">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="margin:0 0 16px;font-weight:bold;font-size:18px"><span style="color:#0076a8">Jayden's</span> <span style="color:#e01f6e">Kids Shop</span></p>
<div style="background:#fff;border-radius:16px;padding:24px">
<h1 style="margin:0 0 12px;font-size:22px">${esc(title)}</h1>
${body}
</div></div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0 0"><a href="${esc(href)}" style="display:inline-block;background:#e01f6e;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:999px">${esc(label)}</a></p>`;

async function send(to: string, subject: string, html: string) {
  const s = sender();
  if (!s) return;
  try {
    const { error } = await s.resend.emails.send({ from: s.from, to, subject, html });
    if (error) console.error("[email] send failed", error.message);
  } catch (e) {
    console.error("[email] send failed", e instanceof Error ? e.message : e);
  }
}

type Loaded = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

function itemsTable({ order, items }: Loaded, lang: "fr" | "en") {
  const rows = items
    .map((i) => {
      const name = (lang === "fr" ? i.product_name_fr || i.product_name_en : i.product_name_en || i.product_name_fr) ?? "";
      const size = (lang === "fr" ? i.size_label_fr || i.size_label_en : i.size_label_en || i.size_label_fr) ?? "";
      return `<tr><td style="padding:6px 0">${esc(name)} · ${esc(size)}${i.color ? ` · ${esc(i.color)}` : ""} × ${i.quantity}</td><td style="padding:6px 0;text-align:right;white-space:nowrap">${formatFCFA(i.line_total ?? i.unit_price * i.quantity)}</td></tr>`;
    })
    .join("");
  const t = lang === "fr" ? { d: "Livraison", t: "Total" } : { d: "Delivery", t: "Total" };
  return `<table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
<tr><td style="padding:6px 0;border-top:1px solid #eee6eb">${t.d}</td><td style="padding:6px 0;border-top:1px solid #eee6eb;text-align:right">${formatFCFA(order.delivery_fee)}</td></tr>
<tr><td style="padding:6px 0;font-weight:bold">${t.t}</td><td style="padding:6px 0;text-align:right;font-weight:bold">${formatFCFA(order.total)}</td></tr></table>`;
}

export async function notifyNewOrder(orderId: string) {
  const s = sender();
  if (!s) return;
  const data = await loadOrder(orderId);
  if (!data) return;
  const { order, settings } = data;
  const ref = `#${order.order_number}`;

  if (s.owner) {
    await send(
      s.owner,
      `New order ${ref} · ${formatFCFA(order.total)}`,
      layout(
        `New order ${ref}`,
        `<p style="margin:0 0 12px">${esc(order.customer_name)} · ${formatCameroonPhone(order.customer_phone)}<br>${esc(order.delivery_zone_name ?? "Delivery fee to agree by phone")} · ${esc(order.delivery_address)}</p>
${itemsTable(data, "en")}
<p style="margin:12px 0 0;color:#5a6072">Waiting for payment. You'll get another email if the customer says they've paid.</p>
${button(`${siteUrl()}/admin/orders/${order.id}`, "Open in admin")}`,
      ),
    );
  }

  if (order.customer_email) {
    const fr = order.locale === "fr";
    const networks = [
      settings?.mtn_momo_number ? { name: "MTN Mobile Money", n: settings.mtn_momo_number, p: settings.mtn_payee_name } : null,
      settings?.orange_money_number ? { name: "Orange Money", n: settings.orange_money_number, p: settings.orange_payee_name } : null,
    ].filter(Boolean) as { name: string; n: string; p: string | null }[];
    const pay = networks
      .map((x) => `<li><b>${esc(x.name)}</b> : ${formatCameroonPhone(x.n)}${x.p ? ` (${esc(x.p)})` : ""}</li>`)
      .join("");
    const deadline = formatDateTime(order.expires_at, fr ? "fr" : "en");
    await send(
      order.customer_email,
      fr ? `Votre commande ${ref} · Jayden's Kids Shop` : `Your order ${ref} · Jayden's Kids Shop`,
      layout(
        fr ? `Merci pour votre commande ${ref}` : `Thank you for your order ${ref}`,
        `${itemsTable(data, fr ? "fr" : "en")}
<p style="margin:16px 0 6px;font-weight:bold">${fr ? `Envoyez ${formatFCFA(order.total)} par Mobile Money :` : `Send ${formatFCFA(order.total)} by Mobile Money:`}</p>
<ul style="margin:0;padding-left:18px">${pay}</ul>
<p style="margin:12px 0 0">${fr ? `Référence : <b>${ref}</b>. À payer avant le ${esc(deadline)}.` : `Reference: <b>${ref}</b>. Please pay before ${esc(deadline)}.`}</p>
<p style="margin:12px 0 0;color:#a3124e">${fr ? "Pas de retour ni de remboursement." : "No returns or refunds."}</p>
${button(`${siteUrl()}/${order.locale}/order/${order.access_token}`, fr ? "Voir ma commande" : "View my order")}`,
      ),
    );
  }
}

export async function notifyPaymentClaimed(orderId: string) {
  const s = sender();
  if (!s?.owner) return;
  const data = await loadOrder(orderId);
  if (!data) return;
  const { order } = data;
  await send(
    s.owner,
    `Payment claimed #${order.order_number} · check ${formatFCFA(order.total)}`,
    layout(
      `Customer says they paid #${order.order_number}`,
      `<p style="margin:0">${esc(order.customer_name)} (${formatCameroonPhone(order.customer_phone)}) says they sent <b>${formatFCFA(order.total)}</b>. Check your Mobile Money, then mark the order as paid.</p>
${button(`${siteUrl()}/admin/orders/${order.id}`, "Open in admin")}`,
    ),
  );
}

export async function notifyStatus(orderId: string, status: Status) {
  if (!sender()) return;
  const data = await loadOrder(orderId);
  const to = data?.order.customer_email;
  if (!data || !to) return;
  const { order } = data;
  const fr = order.locale === "fr";
  const ref = `#${order.order_number}`;
  const text: Record<Status, [string, string]> = {
    paid: [`Paiement reçu pour la commande ${ref}`, `Payment received for order ${ref}`],
    shipped: [`Votre commande ${ref} est en route`, `Your order ${ref} is on its way`],
    delivered: [`Votre commande ${ref} a été livrée`, `Your order ${ref} has been delivered`],
    cancelled: [`Commande ${ref} annulée`, `Order ${ref} cancelled`],
  };
  const title = text[status][fr ? 0 : 1];
  await send(
    to,
    title,
    layout(title, `${itemsTable(data, fr ? "fr" : "en")}${button(`${siteUrl()}/${order.locale}/order/${order.access_token}`, fr ? "Voir ma commande" : "View my order")}`),
  );
}
