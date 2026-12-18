import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { CopyButton } from "@/components/shop/CopyButton";
import { formatDateTime } from "@/i18n/format";
import { requireAdmin } from "@/lib/auth";
import { pick } from "@/lib/catalogue";
import { siteUrl } from "@/lib/env";
import { formatFCFA } from "@/lib/money";
import { STATUS_LABEL, STATUS_STYLE, type OrderStatus } from "@/lib/order-status";
import { formatCameroonPhone, telHref, whatsappHref } from "@/lib/phone";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { OrderActions } from "./OrderActions";

export const metadata: Metadata = { title: "Order" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <div className="pb-10">
      <PageHeader title="Order" back={{ href: "/admin/orders", label: "Orders" }} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <OrderData params={params} />
      </Suspense>
    </div>
  );
}

async function OrderData({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = getAdminSupabase();
  await db.rpc("expire_unpaid_orders");
  const { data: o } = await db.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  if (!o) notFound();

  const status = o.status as OrderStatus;
  const total = formatFCFA(o.total);
  const link = `${siteUrl()}/${o.locale}/order/${o.access_token}`;
  const guide: Partial<Record<OrderStatus, string>> = {
    payment_claimed: `The customer says they sent ${total}. Open your Mobile Money app and look for ${total} from ${formatCameroonPhone(o.customer_phone)} (or the reference #${o.order_number}).`,
    awaiting_payment: `Waiting for ${total}. If it isn't paid by ${formatDateTime(o.expires_at, "en")}, the order cancels itself and the items go back in stock.`,
    paid: "Paid. Prepare the order and send it.",
    shipped: "On its way to the customer.",
  };

  const timeline = [
    ["Ordered", o.created_at],
    ["Customer said paid", o.payment_claimed_at],
    ["Marked paid", o.paid_at],
    ["Sent", o.shipped_at],
    ["Delivered", o.delivered_at],
    [o.cancel_reason === "expired" ? "Cancelled (not paid in time)" : "Cancelled", o.cancelled_at],
  ].filter((x): x is [string, string] => Boolean(x[1]));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
        <div className="flex items-center justify-between gap-3">
          <p className="text-3xl font-extrabold tabular-nums">#{o.order_number}</p>
          <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>
        </div>
        <p className="text-3xl font-extrabold tabular-nums">{total}</p>
        {guide[status] ? <p className="text-[15px] font-semibold">{guide[status]}</p> : null}
        <OrderActions id={o.id} status={status} total={total} />
      </div>

      <Card title="Customer">
        <p className="text-lg font-extrabold">{o.customer_name}</p>
        <p className="text-lg tabular-nums">{formatCameroonPhone(o.customer_phone)}</p>
        {o.customer_email ? <p className="text-[15px] break-all text-ink-muted">{o.customer_email}</p> : null}
        <div className="mt-1 flex flex-wrap gap-2">
          <a href={telHref(o.customer_phone)} className="inline-flex min-h-11 items-center rounded-full bg-pink-500 px-5 font-extrabold text-white no-underline">
            Call
          </a>
          <a
            href={whatsappHref(o.customer_phone)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-full bg-white px-5 font-extrabold text-ink no-underline ring-1 ring-line"
          >
            WhatsApp
          </a>
        </div>
        <p className="text-sm text-ink-muted">Shop language: {o.locale === "fr" ? "French" : "English"}</p>
      </Card>

      <Card title="Delivery">
        <p className="font-extrabold">{o.delivery_zone_name ?? "Fee and time to agree with the customer"}</p>
        <p className="text-[15px] whitespace-pre-line">{o.delivery_address}</p>
        {o.note ? (
          <p className="rounded-2xl bg-surface p-3 text-[15px] whitespace-pre-line">
            <span className="font-bold">Note: </span>
            {o.note}
          </p>
        ) : null}
      </Card>

      <Card title="Items">
        <ul className="flex flex-col gap-2">
          {o.order_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 text-[15px]">
              <span>
                <span className="font-bold">{pick(i.product_name_fr, i.product_name_en, "fr")}</span>
                <span className="text-ink-muted">
                  {" "}
                  · {pick(i.size_label_fr, i.size_label_en, "fr")}
                  {i.color ? (
                    <>
                      {" · "}
                      <span className="font-bold text-pink-700">Colour: {i.color}</span>
                    </>
                  ) : null}{" "}
                  × {i.quantity}
                </span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">{formatFCFA(i.unit_price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1 border-t border-line pt-3 text-[15px]">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="font-bold tabular-nums">{formatFCFA(o.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd className="font-bold tabular-nums">{o.delivery_fee ? formatFCFA(o.delivery_fee) : "Free"}</dd>
          </div>
          <div className="flex justify-between text-lg">
            <dt className="font-extrabold">Total</dt>
            <dd className="font-extrabold tabular-nums">{total}</dd>
          </div>
        </dl>
      </Card>

      <Card title="History">
        <ol className="flex flex-col gap-1.5 text-[15px]">
          {timeline.map(([label, at]) => (
            <li key={label} className="flex justify-between gap-3">
              <span>{label}</span>
              <span className="text-ink-muted tabular-nums">{formatDateTime(at, "en")}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-ink-muted">
          No-returns conditions accepted {formatDateTime(o.returns_policy_accepted_at, "en")}.
        </p>
      </Card>

      <Card title="Customer's order page">
        <p className="text-sm text-ink-muted">
          The page where they pay and follow the order. Send it to them again if they lost it.
        </p>
        <CopyButton value={link} label="Copy link" copied="Copied" className="w-fit" />
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
      <h2 className="text-sm font-extrabold tracking-wide text-ink-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}
