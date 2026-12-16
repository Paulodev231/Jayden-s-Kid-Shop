import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { formatDateTime } from "@/i18n/format";
import { requireAdmin } from "@/lib/auth";
import { formatFCFA } from "@/lib/money";
import { ORDER_STATUSES, STATUS_LABEL, STATUS_STYLE, isOrderStatus, type OrderStatus } from "@/lib/order-status";
import { formatCameroonPhone, normalizeCameroonPhone } from "@/lib/phone";
import { getAdminSupabase } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Orders" };

const OPEN: OrderStatus[] = ["payment_claimed", "awaiting_payment", "paid", "shipped"];

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader title="Orders" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <OrdersData searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrdersData({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const s = typeof params.s === "string" ? params.s : "open";
  const filter: OrderStatus | "open" = isOrderStatus(s) ? s : "open";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 40) : "";

  // Orders are read with the secret key, on the server, after requireAdmin().
  const db = getAdminSupabase();
  await db.rpc("expire_unpaid_orders");

  const counts = Object.fromEntries(
    await Promise.all(
      ORDER_STATUSES.map(async (st) => {
        const { count } = await db.from("orders").select("*", { count: "exact", head: true }).eq("status", st);
        return [st, count ?? 0] as const;
      }),
    ),
  ) as Record<OrderStatus, number>;
  const openCount = OPEN.reduce((n, st) => n + counts[st], 0);

  let query = db
    .from("orders")
    .select("id, order_number, status, customer_name, customer_phone, total, created_at, delivery_zone_name")
    .order("created_at", { ascending: false })
    .limit(100);
  const digits = q.replace(/\D/g, "");
  if (q) {
    const phone = normalizeCameroonPhone(q);
    if (phone) query = query.eq("customer_phone", phone);
    else if (digits && digits.length <= 7) query = query.eq("order_number", Number(digits));
    else query = query.ilike("customer_name", `%${q.replace(/[%_]/g, "")}%`);
  } else if (filter === "open") {
    query = query.in("status", OPEN);
  } else {
    query = query.eq("status", filter);
  }
  const { data: orders } = await query;
  const rank = (st: string) => OPEN.indexOf(st as OrderStatus);
  const list = (orders ?? []).sort((a, b) =>
    filter === "open" && !q ? rank(a.status) - rank(b.status) || b.created_at.localeCompare(a.created_at) : 0,
  );

  const tabs: { key: OrderStatus | "open"; label: string; count: number }[] = [
    { key: "open", label: "Open", count: openCount },
    ...ORDER_STATUSES.map((st) => ({ key: st, label: STATUS_LABEL[st], count: counts[st] })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <form action="/admin/orders" className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          aria-label="Search orders"
          placeholder="Order number, phone or name"
          className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-5 text-base outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
        />
        <button type="submit" className="min-h-12 rounded-full bg-white px-5 font-extrabold ring-1 ring-line">
          Search
        </button>
      </form>

      {!q ? (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {tabs.map((tab) => {
            const active = tab.key === filter;
            return (
              <Link
                key={tab.key}
                href={tab.key === "open" ? "/admin/orders" : `/admin/orders?s=${tab.key}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-extrabold no-underline ${
                  active ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line"
                }`}
              >
                {tab.label}
                <span className={`tabular-nums ${active ? "text-white/80" : "text-ink-muted"}`}>{tab.count}</span>
              </Link>
            );
          })}
        </div>
      ) : (
        <Link href="/admin/orders" className="w-fit text-sm font-bold">
          ← All open orders
        </Link>
      )}

      {list.length ? (
        <ul className="flex flex-col gap-3">
          {list.map((o) => (
            <li key={o.id}>
              <Link
                href={`/admin/orders/${o.id}`}
                className="flex flex-col gap-1.5 rounded-[20px] bg-white p-4 text-ink no-underline shadow-soft ring-1 ring-line"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold tabular-nums">#{o.order_number}</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_STYLE[o.status as OrderStatus]}`}>
                    {STATUS_LABEL[o.status as OrderStatus]}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0 text-[15px]">
                    <p className="truncate font-bold">{o.customer_name}</p>
                    <p className="text-ink-muted tabular-nums">
                      {formatCameroonPhone(o.customer_phone)}
                      {o.delivery_zone_name ? ` · ${o.delivery_zone_name}` : ""}
                    </p>
                    <p className="text-sm text-ink-muted">{formatDateTime(o.created_at, "en")}</p>
                  </div>
                  <p className="shrink-0 text-lg font-extrabold tabular-nums">{formatFCFA(o.total)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-[24px] bg-white p-8 text-center text-ink-muted ring-1 ring-line">
          {q ? `No order matches “${q}”.` : filter === "open" ? "No open orders. New orders appear here." : "Nothing here."}
        </p>
      )}
    </div>
  );
}
