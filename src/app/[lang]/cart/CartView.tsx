"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRightIcon, BagIcon } from "@/components/icons";
import { useQuote } from "@/components/shop/useQuote";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/format";
import { MAX_PER_LINE, cart, lineKey, useCart } from "@/lib/cart";
import { productImageUrl, tx } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";

const noop = () => () => {};

export function CartView({
  locale,
  t,
  common,
  noPhoto,
}: {
  locale: Locale;
  t: Dictionary["cart"];
  common: Dictionary["common"];
  noPhoto: string;
}) {
  const lines = useCart();
  // The cart is in this phone's storage: nothing to show until hydrated.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const { unavailable, reduced } = useQuote(lines);

  if (!hydrated) return <div className="h-48 animate-pulse rounded-[24px] bg-surface" />;

  if (!lines.length) {
    return (
      <div className="card flex flex-col items-center gap-4 rounded-[32px] px-6 py-14 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-pink-50 text-pink-500">
          <BagIcon className="size-8" />
        </span>
        <p className="text-lg font-bold">{t.empty}</p>
        <Link
          href={`/${locale}/shop`}
          className="btn-primary inline-flex min-h-14 items-center gap-2 rounded-full px-7 font-extrabold no-underline"
        >
          {t.continue}
          <ArrowRightIcon className="size-5" />
        </Link>
      </div>
    );
  }

  const subtotal = lines.filter((l) => !unavailable.has(lineKey(l))).reduce((s, l) => s + l.price * l.qty, 0);
  const blocked = lines.some((l) => unavailable.has(lineKey(l)));

  return (
    <div className="flex flex-col gap-5">
      <ul className="card flex flex-col divide-y divide-line rounded-[28px] px-4 sm:px-5">
        {lines.map((l) => {
          const name = tx(l.name, locale);
          const key = lineKey(l);
          const gone = unavailable.has(key);
          return (
            <li key={key} className="flex gap-3 py-4">
              <Link
                href={`/${locale}/p/${l.slug}`}
                className={`relative size-22 shrink-0 overflow-hidden rounded-[18px] bg-gradient-to-b from-pink-50 to-blue-50 ${gone ? "opacity-50" : ""}`}
              >
                {l.image ? (
                  <Image src={productImageUrl(l.image)} alt="" fill sizes="96px" className="object-cover" />
                ) : (
                  <span className="grid size-full place-items-center p-1 text-center text-[11px] font-bold text-pink-600">{noPhoto}</span>
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/${locale}/p/${l.slug}`} className="line-clamp-2 font-extrabold text-ink no-underline">
                      {name}
                    </Link>
                    <p className="text-sm text-ink-muted">
                      {fill(t.sizeLabel, { size: tx(l.size, locale) })}
                      {l.color ? ` · ${fill(t.colorLabel, { color: l.color })}` : null}
                    </p>
                  </div>
                  <p className="shrink-0 font-extrabold tabular-nums">{formatFCFA(l.price * l.qty)}</p>
                </div>
                {gone ? (
                  <p className="text-sm font-bold text-pink-700">{t.unavailable}</p>
                ) : reduced[key] ? (
                  <p className="text-sm font-bold text-pink-700">{fill(t.reduced, { n: reduced[key] })}</p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                  {!gone ? (
                    <div className="flex items-center rounded-full bg-white ring-1 ring-ink/10">
                      <button
                        type="button"
                        aria-label={`− ${name}`}
                        disabled={l.qty <= 1}
                        onClick={() => cart.setQty(key, l.qty - 1)}
                        className="grid size-11 place-items-center text-xl font-extrabold disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="w-7 text-center font-extrabold tabular-nums">{l.qty}</span>
                      <button
                        type="button"
                        aria-label={`+ ${name}`}
                        disabled={l.qty >= MAX_PER_LINE || reduced[key] === l.qty}
                        onClick={() => cart.setQty(key, l.qty + 1)}
                        className="grid size-11 place-items-center text-xl font-extrabold disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => cart.remove(key)}
                    aria-label={fill(t.removeLabel, { name })}
                    className="min-h-11 rounded-full px-3 text-sm font-bold text-ink-muted underline underline-offset-4"
                  >
                    {t.remove}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="glass flex flex-col gap-3 rounded-[28px] p-5 sm:p-6">
        <div className="flex items-baseline justify-between">
          <span className="text-lg font-bold">{t.subtotal}</span>
          <span className="text-2xl font-extrabold tabular-nums">{formatFCFA(subtotal)}</span>
        </div>
        <p className="text-sm text-ink-muted">{t.deliveryLater}</p>
        {blocked ? (
          <span className="inline-flex min-h-13 items-center justify-center rounded-full bg-line px-6 font-extrabold text-ink-muted">
            {t.checkout}
          </span>
        ) : (
          <Link
            href={`/${locale}/checkout`}
            className="btn-primary inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-6 text-[17px] font-extrabold no-underline"
          >
            {t.checkout}
            <ArrowRightIcon className="size-5" />
          </Link>
        )}
        <p className="text-center text-sm font-bold text-pink-700">{common.returnsNote}</p>
      </div>
      <Link href={`/${locale}/shop`} className="text-center font-bold">
        {t.continue}
      </Link>
    </div>
  );
}
