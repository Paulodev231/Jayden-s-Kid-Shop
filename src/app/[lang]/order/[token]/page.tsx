import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { CheckIcon, ClockIcon, PhoneIcon, TruckIcon, WalletIcon } from "@/components/icons";
import { CopyButton } from "@/components/shop/CopyButton";
import { WhatsAppButton } from "@/components/shop/WhatsAppButton";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill, formatDateTime } from "@/i18n/format";
import { pick } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { getShopSettings } from "@/lib/shop";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { AutoRefresh } from "./AutoRefresh";
import { ClaimButton } from "./ClaimButton";

export const metadata: Metadata = {
  title: "Commande · Order",
  // Private page: never in search results, never sent as a referrer.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const TOKEN = /^[0-9a-f]{64}$/;

export default function OrderPage({ params }: PageProps<"/[lang]/order/[token]">) {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Suspense fallback={<div className="h-[28rem] animate-pulse rounded-[32px] bg-white/60" />}>
        <OrderView params={params} />
      </Suspense>
    </div>
  );
}

type Status = "awaiting_payment" | "payment_claimed" | "paid" | "shipped" | "delivered" | "cancelled";

async function loadOrder(token: string) {
  // Read on the server only, with the secret key, by the unguessable token.
  // Customers never query the orders table themselves.
  const db = getAdminSupabase();
  await db.rpc("expire_unpaid_orders");
  const { data: order } = await db
    .from("orders")
    .select(
      "id, order_number, status, cancel_reason, subtotal, delivery_fee, total, delivery_zone_name, delivery_address, expires_at, created_at, order_items(id, product_name_fr, product_name_en, size_label_fr, size_label_en, unit_price, quantity)",
    )
    .eq("access_token", token)
    .maybeSingle();
  return order;
}

async function OrderView({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const locale = await getLocale();
  const [dict, settings] = await Promise.all([getDictionary(locale), getShopSettings()]);
  const t = dict.order;
  const order = TOKEN.test(token) ? await loadOrder(token) : null;

  if (!order) {
    return <p className="card rounded-[28px] px-6 py-10 text-center text-lg font-bold text-pink-700">{t.notFound}</p>;
  }

  const status = order.status as Status;
  const ref = `#${order.order_number}`;
  const statusText =
    status === "cancelled" && order.cancel_reason === "expired" ? t.statusText.expired : t.statusText[status];
  const tone =
    status === "cancelled"
      ? "bg-surface text-ink"
      : status === "awaiting_payment"
        ? "bg-pink-50 text-pink-700"
        : "bg-blue-50 text-blue-700";
  const waiting = status === "awaiting_payment" || status === "payment_claimed";
  // No zone: the delivery fee and time are agreed by phone/WhatsApp.
  const agreeLater = !order.delivery_zone_name;

  return (
    <div className="flex flex-col gap-5">
      {waiting ? <AutoRefresh /> : null}

      <div className="flex flex-col gap-3">
        <h1 className="font-display text-[2.2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-5xl">
          {fill(t.title, { n: ref })}
        </h1>
        <div className={`flex items-start gap-3 rounded-[26px] p-4 ring-1 ring-white ${tone}`} role="status">
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-soft">
            {status === "awaiting_payment" ? (
              <WalletIcon className="size-5" />
            ) : status === "payment_claimed" ? (
              <ClockIcon className="size-5" />
            ) : status === "shipped" ? (
              <TruckIcon className="size-5" />
            ) : (
              <CheckIcon className="size-5" />
            )}
          </span>
          <div>
            <p className="text-lg font-extrabold">{t.status[status]}</p>
            <p className="text-[15px] font-semibold text-ink">{statusText}</p>
          </div>
        </div>
      </div>

      {status === "awaiting_payment" ? (
        <section aria-labelledby="pay-title" className="card flex flex-col gap-5 rounded-[32px] p-5 sm:p-7">
          <h2 id="pay-title" className="font-display text-2xl font-semibold">
            {t.payTitle}
          </h2>

          <Row label={t.amount}>
            <span className="text-[2.1rem] leading-none font-extrabold tabular-nums">{formatFCFA(order.total)}</span>
            <CopyButton value={String(order.total)} label={dict.common.copy} copied={dict.common.copied} ariaLabel={`${dict.common.copy} ${t.amount}`} />
          </Row>
          {agreeLater ? <p className="-mt-2 text-sm font-bold text-blue-700">{t.amountNote}</p> : null}

          {settings.networks.length ? (
            settings.networks.map((n) => (
              <div key={n.id} className="flex flex-col gap-1 rounded-[22px] bg-gradient-to-br from-pink-50 to-blue-50 p-4 ring-1 ring-white">
                <p className="text-sm font-extrabold tracking-wide text-ink-muted uppercase">{n.name}</p>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-2xl font-extrabold tracking-wide tabular-nums">{formatCameroonPhone(n.number)}</span>
                  <CopyButton value={n.number} label={dict.common.copy} copied={dict.common.copied} ariaLabel={`${dict.common.copy} ${t.sendTo}`} />
                </div>
                {n.payee ? (
                  <p className="text-[15px]">
                    {t.payee} <span className="font-extrabold">{n.payee}</span>
                  </p>
                ) : null}
              </div>
            ))
          ) : (
            <p className="rounded-2xl bg-pink-50 p-4 font-bold text-pink-700">{t.noNetworks}</p>
          )}

          <Row label={t.reference} hint={t.referenceHint}>
            <span className="text-2xl font-extrabold tabular-nums">{ref}</span>
            <CopyButton value={ref} label={dict.common.copy} copied={dict.common.copied} ariaLabel={`${dict.common.copy} ${t.reference}`} />
          </Row>

          <ol className="flex flex-col gap-2">
            {t.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-[15px]">
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white ${i % 2 ? "bg-blue-500" : "bg-pink-500"}`}>
                  {i + 1}
                </span>
                <span className="pt-0.5">{fill(step, { amount: formatFCFA(order.total) })}</span>
              </li>
            ))}
          </ol>

          {settings.networks.length ? (
            <ClaimButton token={token} label={t.sent} sending={t.sending} error={t.sentError} />
          ) : null}
          <p className="flex items-start gap-2 text-sm font-semibold text-ink-muted">
            <ClockIcon className="mt-0.5 size-4 shrink-0" />
            {fill(t.deadline, { date: formatDateTime(order.expires_at, locale) })}
          </p>
        </section>
      ) : null}

      <section aria-labelledby="items-title" className="glass flex flex-col gap-3 rounded-[28px] p-5 sm:p-6">
        <h2 id="items-title" className="font-display text-xl font-semibold">
          {t.items}
        </h2>
        <ul className="flex flex-col gap-2">
          {order.order_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 text-[15px]">
              <span>
                <span className="font-bold">{pick(i.product_name_fr, i.product_name_en, locale)}</span>
                <span className="text-ink-muted">
                  {" "}
                  · {fill(t.sizeLabel, { size: pick(i.size_label_fr, i.size_label_en, locale) })} × {i.quantity}
                </span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">{formatFCFA(i.unit_price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1 border-t border-line pt-3 text-[15px]">
          <div className="flex justify-between">
            <dt>{t.subtotal}</dt>
            <dd className="font-bold tabular-nums">{formatFCFA(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t.deliveryFee}</dt>
            <dd className={agreeLater ? "text-right font-bold text-ink-muted" : "font-bold tabular-nums"}>
              {agreeLater ? t.deliveryAgreed : order.delivery_fee ? formatFCFA(order.delivery_fee) : dict.common.free}
            </dd>
          </div>
          <div className="flex justify-between text-lg">
            <dt className="font-extrabold">{t.total}</dt>
            <dd className="font-extrabold tabular-nums">{formatFCFA(order.total)}</dd>
          </div>
        </dl>
        <div className="border-t border-line pt-3 text-[15px]">
          <p className="font-extrabold">{t.deliveryTitle}</p>
          <p className="text-ink-muted">
            {agreeLater ? order.delivery_address : `${order.delivery_zone_name} · ${order.delivery_address}`}
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-3 rounded-[28px] bg-blue-50 p-5 ring-1 ring-white">
        <p className="font-bold text-blue-700">{t.keepLink}</p>
        <CopyButton value="@url" label={t.copyLink} copied={dict.common.copied} className="w-fit" />
      </div>

      {settings.phones.length || settings.whatsapp ? (
        <div className="flex flex-col gap-3">
          <p className="text-[15px] font-semibold">{fill(t.questions, { ref })}</p>
          <WhatsAppButton number={settings.whatsapp} message={fill(t.waAbout, { ref })} label={dict.common.whatsappCta} className="w-full sm:w-fit" />
          <div className="flex flex-wrap gap-2">
            {settings.phones.map((p) => (
              <a
                key={p}
                href={telHref(p)}
                className="card inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-extrabold text-ink no-underline"
              >
                <PhoneIcon className="size-[18px] text-pink-500" />
                <span className="tabular-nums">{formatCameroonPhone(p)}</span>
              </a>
            ))}
          </div>
        </div>
      ) : null}

      <p className="rounded-2xl bg-pink-50 px-4 py-3 text-[15px] font-bold text-pink-700">{dict.common.returnsNote}</p>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-extrabold tracking-wide text-ink-muted uppercase">{label}</p>
      <div className="flex items-center justify-between gap-3">{children}</div>
      {hint ? <p className="text-sm text-ink-muted">{hint}</p> : null}
    </div>
  );
}
