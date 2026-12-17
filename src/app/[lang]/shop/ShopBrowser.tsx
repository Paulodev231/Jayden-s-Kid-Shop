"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { ProductCard, type CardLabels, type CardProduct } from "@/components/shop/ProductCard";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/format";
import type { Audience } from "@/lib/shop";

export type BrowserProduct = CardProduct & { categoryId: string | null; audience: Audience | null; sizeSlugs: string[] };

type Sort = "new" | "price-asc" | "price-desc";

export function ShopBrowser({
  locale,
  products,
  categories,
  audiences,
  sizes,
  labels,
  t,
}: {
  locale: Locale;
  products: BrowserProduct[];
  categories: { id: string; slug: string; name: string }[];
  /** Girls / boys, only those with products. */
  audiences: ("girls" | "boys")[];
  sizes: { slug: string; label: string }[];
  labels: CardLabels;
  t: Dictionary["shop"];
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categorySlug = params.get("c") ?? "";
  const size = params.get("size") ?? "";
  const sortParam = params.get("sort");
  const sort: Sort = sortParam === "price-asc" || sortParam === "price-desc" ? sortParam : "new";
  const category = categories.find((c) => c.slug === categorySlug);
  const forParam = params.get("for");
  const audience = audiences.find((a) => a === forParam) ?? null;

  const shown = useMemo(() => {
    const list = products.filter(
      (p) =>
        (!audience || p.audience === audience || p.audience === "both") &&
        (!category || p.categoryId === category.id) &&
        (!size || p.sizeSlugs.includes(size)),
    );
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    // "new": catalogue order (newest first), sold out items last.
    if (sort === "new") list.sort((a, b) => Number(b.inStock) - Number(a.inStock));
    return list;
  }, [products, audience, category, size, sort]);

  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const chip = (active: boolean) =>
    `inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[15px] font-bold transition-colors ${
      active ? "btn-dark" : "bg-white/80 text-ink ring-1 ring-ink/10 hover:bg-white"
    }`;

  return (
    <div className="flex flex-col gap-5">
      <div className="glass flex flex-col gap-3 rounded-[28px] p-3 sm:p-4">
        {audiences.length ? (
          <div role="group" aria-label={t.audience} className="grid grid-cols-3 gap-1 rounded-full bg-ink/5 p-1">
            {[null, ...audiences].map((a) => {
              const active = audience === a;
              return (
                <button
                  key={a ?? "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => set("for", a ?? "")}
                  className={`min-h-11 rounded-full px-3 text-[15px] font-extrabold transition-colors ${
                    active
                      ? a === "boys"
                        ? "bg-blue-600 text-white shadow-blue"
                        : a === "girls"
                          ? "btn-primary"
                          : "btn-dark"
                      : "text-ink hover:bg-white/70"
                  }`}
                >
                  {a === "girls" ? t.girls : a === "boys" ? t.boys : t.everyone}
                </button>
              );
            })}
          </div>
        ) : null}
        {categories.length > 1 ? (
          <div role="group" aria-label={t.categories} className="-m-1.5 flex gap-2 overflow-x-auto p-1.5 [scrollbar-width:none] sm:flex-wrap">
            <button type="button" aria-pressed={!category} className={chip(!category)} onClick={() => set("c", "")}>
              {t.all}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category?.id === c.id}
                className={chip(category?.id === c.id)}
                onClick={() => set("c", category?.id === c.id ? "" : c.slug)}
              >
                {c.name}
              </button>
            ))}
          </div>
        ) : null}

        {sizes.length > 1 ? (
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm font-bold text-ink-muted">{t.size}</span>
            <div role="group" aria-label={t.size} className="-my-1.5 -mr-1.5 flex gap-2 overflow-x-auto py-1.5 pr-1.5 [scrollbar-width:none] sm:flex-wrap">
              <button type="button" aria-pressed={!size} className={chip(!size)} onClick={() => set("size", "")}>
                {t.allSizes}
              </button>
              {sizes.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  aria-pressed={size === s.slug}
                  className={chip(size === s.slug)}
                  onClick={() => set("size", size === s.slug ? "" : s.slug)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] font-bold text-ink-muted" aria-live="polite">
            {shown.length === 1 ? t.countOne : fill(t.countMany, { n: shown.length })}
          </p>
          <label className="flex items-center gap-2 text-sm font-bold text-ink-muted">
            {t.sort}
            <select
              value={sort}
              onChange={(e) => set("sort", e.target.value === "new" ? "" : e.target.value)}
              className="min-h-11 rounded-full bg-white px-4 text-[15px] font-bold text-ink ring-1 ring-ink/10"
            >
              <option value="new">{t.sortNew}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
            </select>
          </label>
        </div>
      </div>

      {shown.length ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
          {shown.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} locale={locale} labels={labels} preload={i < 2} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="card flex flex-col items-center gap-4 rounded-[28px] px-6 py-12 text-center">
          <p className="text-lg font-bold">{t.none}</p>
          <button
            type="button"
            onClick={() => router.replace(pathname, { scroll: false })}
            className="btn-dark inline-flex min-h-11 items-center rounded-full px-5 font-extrabold"
          >
            {t.reset}
          </button>
        </div>
      )}
    </div>
  );
}
