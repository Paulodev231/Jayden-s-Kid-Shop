import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { productImageUrl, tx, type Bilingual } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";

export type CardProduct = {
  id: string;
  slug: string;
  name: Bilingual;
  price: number;
  badge: "new" | "bestseller" | null;
  image: string | null;
  inStock: boolean;
};

export type CardLabels = { soldOut: string; badgeNew: string; badgeBestseller: string; noPhoto: string };

/** Works in server and client components (no hooks). */
export function ProductCard({
  product,
  locale,
  labels,
  preload = false,
}: {
  product: CardProduct;
  locale: Locale;
  labels: CardLabels;
  preload?: boolean;
}) {
  const name = tx(product.name, locale);
  return (
    <Link href={`/${locale}/p/${product.slug}`} className="group flex flex-col gap-3 text-ink no-underline">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[26px] bg-gradient-to-b from-pink-50 to-blue-50 shadow-[0_0_0_1px_rgb(27_32_48/0.05),0_14px_30px_-18px_rgb(27_32_48/0.35)] transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_0_0_1px_rgb(27_32_48/0.06),0_22px_40px_-18px_rgb(27_32_48/0.4)]">
        {product.image ? (
          <Image
            src={productImageUrl(product.image)}
            alt=""
            fill
            preload={preload}
            sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
            className={`object-cover transition-transform duration-700 group-hover:scale-[1.04] ${product.inStock ? "" : "opacity-60 grayscale-[35%]"}`}
          />
        ) : (
          <span className="grid size-full place-items-center px-3 text-center text-sm font-bold text-pink-600">
            {labels.noPhoto}
          </span>
        )}
        {/* Light sheen at the top edge, like a glossy print. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[26px] ring-1 ring-white/50 ring-inset" />
        {!product.inStock ? (
          <span className="glass-dark absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-extrabold">
            {labels.soldOut}
          </span>
        ) : product.badge ? (
          <span
            className={`glass absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-extrabold ${
              product.badge === "new" ? "text-pink-600" : "text-blue-600"
            }`}
          >
            {product.badge === "new" ? labels.badgeNew : labels.badgeBestseller}
          </span>
        ) : null}
        <span className="glass absolute bottom-3 left-3 rounded-full px-3.5 py-1.5 text-[15px] font-extrabold tabular-nums">
          {formatFCFA(product.price)}
        </span>
      </div>
      <h3 className="line-clamp-2 px-1 text-[15px] leading-snug font-bold">{name}</h3>
    </Link>
  );
}

/** Card data from a catalogue product (type-only import: no server code here). */
export function toCard(p: import("@/lib/shop").ShopProduct): CardProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price,
    badge: p.badge,
    image: p.images[0]?.path ?? null,
    inStock: p.inStock,
  };
}

export function cardLabels(dict: { common: { soldOut: string; badgeNew: string; badgeBestseller: string }; product: { noPhoto: string } }): CardLabels {
  return {
    soldOut: dict.common.soldOut,
    badgeNew: dict.common.badgeNew,
    badgeBestseller: dict.common.badgeBestseller,
    noPhoto: dict.product.noPhoto,
  };
}
