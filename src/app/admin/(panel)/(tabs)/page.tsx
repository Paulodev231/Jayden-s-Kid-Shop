import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminSupabase } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * The owner's twice-daily check. Orders needing action come first and big:
 * "payment claimed" (check your MoMo app) above "awaiting payment".
 */
export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-extrabold tracking-tight">Today</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardData />
      </Suspense>
    </div>
  );
}

async function DashboardData() {
  const admin = await requireAdmin();
  const db = getAdminSupabase();
  await db.rpc("expire_unpaid_orders");

  const count = (query: PromiseLike<{ count: number | null }>) =>
    Promise.resolve(query).then((r) => r.count ?? 0);

  const [claimed, awaiting, zones, sizeGroups, activeProducts, settings] =
    await Promise.all([
      count(
        db
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("status", "payment_claimed"),
      ),
      count(
        db
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("status", "awaiting_payment"),
      ),
      count(
        db
          .from("delivery_zones")
          .select("*", { count: "exact", head: true })
          .eq("is_active", true),
      ),
      count(db.from("size_groups").select("*", { count: "exact", head: true })),
      count(
        db
          .from("products")
          .select("*", { count: "exact", head: true })
          .eq("is_active", true),
      ),
      db
        .from("store_settings")
        .select(
          "mtn_momo_number, mtn_payee_name, orange_money_number, orange_payee_name",
        )
        .maybeSingle()
        .then((r) => r.data),
    ]);

  const hasPaymentNumber = Boolean(
    settings?.mtn_momo_number || settings?.orange_money_number,
  );
  const hasPayeeName = Boolean(
    (settings?.mtn_momo_number && settings.mtn_payee_name) ||
    (settings?.orange_money_number && settings.orange_payee_name),
  );

  const setup = [
    {
      done: hasPaymentNumber,
      label: "Mobile Money number",
      why: "Customers can't pay until a number is set.",
      href: "/admin/settings",
    },
    {
      done: hasPayeeName,
      label: "Name the money arrives under",
      why: "Shown next to the number so customers know they have the right account.",
      href: "/admin/settings",
    },
    {
      done: zones > 0,
      label: "Delivery zones",
      why: "Checkout needs at least one zone and fee.",
      href: "/admin/delivery",
    },
    {
      done: sizeGroups > 0,
      label: "Sizes",
      why: "Every product needs a size group.",
      href: "/admin/sizes",
    },
    {
      done: activeProducts > 0,
      label: "Products on sale",
      why: "Nothing shows in the shop yet.",
      href: "/admin/products",
    },
  ];
  const remaining = setup.filter((s) => !s.done).length;

  return (
    <>
      <section aria-labelledby="needs-action" className="flex flex-col gap-3">
        <h2
          id="needs-action"
          className="text-sm font-bold tracking-wide text-ink-muted uppercase"
        >
          Orders needing action
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <CountCard
            count={claimed}
            title="Check payment"
            hint="Check your MoMo app, then mark paid"
            tone="pink"
            href="/admin/orders?s=payment_claimed"
          />
          <CountCard
            count={awaiting}
            title="Unpaid"
            hint="Not paid yet"
            tone="blue"
            href="/admin/orders?s=awaiting_payment"
          />
        </div>
      </section>

      {remaining > 0 ? (
        <section
          aria-labelledby="setup"
          className="flex flex-col gap-3 rounded-[28px] bg-white p-5 shadow-soft ring-1 ring-line"
        >
          <div>
            <h2 id="setup" className="text-lg font-extrabold tracking-tight">
              Shop setup
            </h2>
            <p className="text-sm text-ink-muted">
              {remaining} {remaining === 1 ? "step" : "steps"} left before
              customers can order.
            </p>
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {setup.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="flex items-start gap-3 py-3 text-ink no-underline"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                      item.done ? "bg-blue-500 text-white" : "ring-2 ring-line"
                    }`}
                  >
                    {item.done ? "✓" : ""}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-bold">
                      {item.label}
                      <span className="sr-only">
                        {item.done ? " (done)" : " (to do)"}
                      </span>
                    </span>
                    {!item.done ? (
                      <span className="text-sm text-ink-muted">{item.why}</span>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-sm text-ink-muted">Signed in as {admin.email}</p>
    </>
  );
}

function CountCard({
  count,
  title,
  hint,
  tone,
  href,
}: {
  href: string;
  count: number;
  title: string;
  hint: string;
  tone: "pink" | "blue";
}) {
  const active = count > 0;
  const styles = active
    ? tone === "pink"
      ? "bg-pink-500 text-white shadow-pink"
      : "bg-blue-600 text-white"
    : "bg-white text-ink ring-1 ring-line";
  return (
    <Link
      href={href}
      className={`flex min-h-36 flex-col justify-between rounded-[24px] p-4 no-underline ${styles}`}
    >
      <span className="text-5xl leading-none font-extrabold tabular-nums">
        {count}
      </span>
      <span>
        <span className="block font-extrabold">{title}</span>
        <span
          className={`block text-sm ${active ? "text-white/90" : "text-ink-muted"}`}
        >
          {hint}
        </span>
      </span>
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-3">
      <div className="h-4 w-40 rounded bg-line" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-36 rounded-[24px] bg-white ring-1 ring-line" />
        <div className="h-36 rounded-[24px] bg-white ring-1 ring-line" />
      </div>
      <div className="h-64 rounded-[28px] bg-white ring-1 ring-line" />
    </div>
  );
}
