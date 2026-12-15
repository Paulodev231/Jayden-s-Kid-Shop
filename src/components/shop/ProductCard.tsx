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
    <Link href={`/${locale}/p/${product.slug}`} className="group flex flex-col gap-2.5 text-ink no-underline">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-pink-50">
        {product.image ? (
          <Image
            src={productImageUrl(product.image)}
            alt=""
            fill
            preload={preload}
            sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
            className={`object-cover transition-transform duration-500 group-hover:scale-[1.03] ${product.inStock ? "" : "opacity-60 grayscale-[35%]"}`}
          />
        ) : (
          <span className="grid size-full place-items-center px-3 text-center text-sm font-bold text-pink-600">
            {labels.noPhoto}
          </span>
        )}
        {!product.inStock ? (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-extrabold text-white">
            {labels.soldOut}
          </span>
        ) : product.badge ? (
          <span
            className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs font-extrabold text-white ${
              product.badge === "new" ? "bg-pink-500" : "bg-blue-600"
            }`}
          >
            {product.badge === "new" ? labels.badgeNew : labels.badgeBestseller}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5 px-0.5">
        <h3 className="line-clamp-2 text-[15px] leading-snug font-bold">{name}</h3>
        <p className="text-[15px] font-extrabold tabular-nums">{formatFCFA(product.price)}</p>
      </div>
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
