"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { CheckIcon, RulerIcon } from "@/components/icons";
import { Dialog } from "@/components/shop/Dialog";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/format";
import { MAX_PER_LINE, cart, qtyOfSize, useCart } from "@/lib/cart";
import { tx, type Bilingual } from "@/lib/catalogue";

type Size = { variantId: string; label: Bilingual; stock: number };

export function AddToCart({
  locale,
  product,
  sizes,
  colors,
  guide,
  t,
  common,
  guideTitle,
}: {
  locale: Locale;
  product: { id: string; slug: string; name: Bilingual; price: number; image: string | null };
  sizes: Size[];
  /** Colours the buyer picks from (stock is per size). Empty: no choice. */
  colors: string[];
  /** The size table for this product, rendered on the server. */
  guide: ReactNode;
  t: Dictionary["product"];
  common: Dictionary["common"];
  guideTitle: string;
}) {
  const lines = useCart();
  const available = sizes.filter((s) => s.stock > 0);
  const [selected, setSelected] = useState<string | null>(available.length === 1 && sizes.length === 1 ? available[0].variantId : null);
  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0] : null);
  const [qty, setQty] = useState(1);
  const colorGroup = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);

  const size = sizes.find((s) => s.variantId === selected) ?? null;
  // The colours of a size share its stock.
  const inCart = size ? qtyOfSize(lines, size.variantId) : 0;
  const maxQty = size ? Math.max(0, Math.min(size.stock, MAX_PER_LINE) - inCart) : MAX_PER_LINE;
  const soldOut = available.length === 0;

  function add() {
    if (colors.length && !color) {
      setMessage({ tone: "error", text: t.pickColorFirst });
      colorGroup.current?.querySelector<HTMLButtonElement>("button")?.focus();
      return;
    }
    if (!size) {
      setMessage({ tone: "error", text: t.pickSizeFirst });
      group.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
      return;
    }
    const added = cart.add(
      {
        variantId: size.variantId,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        size: size.label,
        color: colors.length ? color : null,
        price: product.price,
        image: product.image,
      },
      Math.min(qty, Math.max(1, maxQty)),
      size.stock,
    );
    setMessage(added ? { tone: "ok", text: t.added } : { tone: "error", text: t.allInCart });
    setQty(1);
  }

  return (
    <div className="flex flex-col gap-5">
      {colors.length && !soldOut ? (
        <div className="flex flex-col gap-3">
          <p id="color-label" className="font-extrabold">
            {color ? `${t.color} : ${color}` : t.chooseColor}
          </p>
          <div ref={colorGroup} role="radiogroup" aria-labelledby="color-label" className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const active = c === color;
              return (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setColor(c);
                    setMessage(null);
                  }}
                  className={`min-h-12 rounded-2xl px-4 text-[16px] font-extrabold transition-colors ${
                    active ? "btn-dark" : "bg-white text-ink ring-1 ring-ink/10 hover:ring-ink/40"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p id="size-label" className="font-extrabold">
            {size ? `${t.size} : ${tx(size.label, locale)}` : t.chooseSize}
          </p>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-extrabold text-blue-600 underline-offset-4 hover:underline"
          >
            <RulerIcon className="size-5" />
            {t.sizeGuide}
          </button>
        </div>
        <div ref={group} role="radiogroup" aria-labelledby="size-label" className="flex flex-wrap gap-2">
          {sizes.map((s) => {
            const out = s.stock <= 0;
            const active = s.variantId === selected;
            return (
              <button
                key={s.variantId}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={out}
                onClick={() => {
                  setSelected(s.variantId);
                  setQty(1);
                  setMessage(null);
                }}
                className={`relative min-h-12 min-w-16 rounded-2xl px-4 text-[16px] font-extrabold transition-colors ${
                  active
                    ? "btn-dark"
                    : out
                      ? "bg-surface text-ink-muted line-through decoration-2"
                      : "bg-white text-ink ring-1 ring-ink/10 hover:ring-ink/40"
                }`}
              >
                {tx(s.label, locale)}
                {out ? <span className="sr-only"> ({common.soldOut})</span> : null}
              </button>
            );
          })}
        </div>
        {size && size.stock > 0 && size.stock <= 3 ? (
          <p className="text-[15px] font-bold text-pink-600">{fill(t.onlyLeft, { n: size.stock })}</p>
        ) : null}
      </div>

      {!soldOut ? (
        <div className="flex items-stretch gap-3">
          <div className="flex items-center rounded-full bg-white ring-1 ring-ink/10" role="group" aria-label={t.quantity}>
            <button
              type="button"
              aria-label={t.decrease}
              disabled={qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid size-12 place-items-center text-2xl font-extrabold disabled:opacity-30"
            >
              −
            </button>
            <span aria-live="polite" className="w-8 text-center text-lg font-extrabold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              aria-label={t.increase}
              disabled={qty >= Math.max(1, maxQty)}
              onClick={() => setQty((q) => Math.min(Math.max(1, maxQty), q + 1))}
              className="grid size-12 place-items-center text-2xl font-extrabold disabled:opacity-30"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={add}
            className="btn-primary min-h-14 flex-1 rounded-full px-6 text-[17px] font-extrabold transition-transform active:scale-[0.98]"
          >
            {t.addToCart}
          </button>
        </div>
      ) : (
        <p className="rounded-2xl bg-surface px-4 py-3 text-center font-extrabold text-ink-muted">{common.soldOut}</p>
      )}

      <div aria-live="polite">
        {message ? (
          message.tone === "ok" ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-blue-50 px-4 py-2 text-blue-700">
              <span className="flex items-center gap-2 font-extrabold">
                <CheckIcon className="size-5" />
                {message.text}
              </span>
              <Link
                href={`/${locale}/cart`}
                className="inline-flex min-h-11 items-center rounded-full bg-white px-4 font-extrabold text-blue-700 no-underline ring-1 ring-blue-200"
              >
                {t.viewCart}
              </Link>
            </div>
          ) : (
            <p role="alert" className="rounded-2xl bg-pink-50 px-4 py-3 font-bold text-pink-700">
              {message.text}
            </p>
          )
        ) : null}
      </div>

      <Dialog open={guideOpen} onClose={() => setGuideOpen(false)} title={guideTitle} closeLabel={common.close}>
        {guide}
      </Dialog>
    </div>
  );
}
