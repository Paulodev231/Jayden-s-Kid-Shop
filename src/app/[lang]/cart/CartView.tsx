"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRightIcon, BagIcon } from "@/components/icons";
import { useQuote } from "@/components/shop/useQuote";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/format";
import { MAX_PER_LINE, cart, useCart } from "@/lib/cart";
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
      <div className="flex flex-col items-center gap-4 rounded-[28px] bg-pink-50 px-6 py-14 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-white text-pink-500">
          <BagIcon className="size-8" />
        </span>
        <p className="text-lg font-bold">{t.empty}</p>
        <Link
          href={`/${locale}/shop`}
          className="inline-flex min-h-13 items-center gap-2 rounded-full bg-pink-500 px-7 font-extrabold text-white no-underline shadow-pink"
        >
          {t.continue}
          <ArrowRightIcon className="size-5" />
        </Link>
      </div>
    );
  }

  const subtotal = lines.filter((l) => !unavailable.has(l.variantId)).reduce((s, l) => s + l.price * l.qty, 0);
  const blocked = lines.some((l) => unavailable.has(l.variantId));

  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col divide-y divide-line rounded-[24px] bg-white px-4 shadow-soft ring-1 ring-line">
        {lines.map((l) => {
          const name = tx(l.name, locale);
          const gone = unavailable.has(l.variantId);
          return (
            <li key={l.variantId} className="flex gap-3 py-4">
              <Link
                href={`/${locale}/p/${l.slug}`}
                className={`relative size-22 shrink-0 overflow-hidden rounded-2xl bg-pink-50 ${gone ? "opacity-50" : ""}`}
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
                    <p className="text-sm text-ink-muted">{fill(t.sizeLabel, { size: tx(l.size, locale) })}</p>
                  </div>
                  <p className="shrink-0 font-extrabold tabular-nums">{formatFCFA(l.price * l.qty)}</p>
                </div>
                {gone ? (
                  <p className="text-sm font-bold text-pink-700">{t.unavailable}</p>
                ) : reduced[l.variantId] ? (
                  <p className="text-sm font-bold text-pink-700">{fill(t.reduced, { n: reduced[l.variantId] })}</p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                  {!gone ? (
                    <div className="flex items-center rounded-full ring-1 ring-line">
                      <button
                        type="button"
                        aria-label={`− ${name}`}
                        disabled={l.qty <= 1}
                        onClick={() => cart.setQty(l.variantId, l.qty - 1)}
                        className="grid size-11 place-items-center text-xl font-extrabold disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="w-7 text-center font-extrabold tabular-nums">{l.qty}</span>
                      <button
                        type="button"
                        aria-label={`+ ${name}`}
                        disabled={l.qty >= MAX_PER_LINE || reduced[l.variantId] === l.qty}
                        onClick={() => cart.setQty(l.variantId, l.qty + 1)}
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
                    onClick={() => cart.remove(l.variantId)}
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

      <div className="flex flex-col gap-3 rounded-[24px] bg-surface p-5">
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
            className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-pink-500 px-6 text-[17px] font-extrabold text-white no-underline shadow-pink"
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
