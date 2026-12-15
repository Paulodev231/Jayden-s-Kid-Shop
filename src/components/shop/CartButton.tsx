"use client";

import Link from "next/link";
import { BagIcon } from "@/components/icons";
import { fill } from "@/i18n/format";
import { cartCount, useCart } from "@/lib/cart";

export function CartButton({ href, label, labelWithCount }: { href: string; label: string; labelWithCount: string }) {
  const count = cartCount(useCart());
  return (
    <Link
      href={href}
      aria-label={count ? fill(labelWithCount, { n: count }) : label}
      className="relative grid size-11 shrink-0 place-items-center rounded-full bg-pink-500 text-white no-underline shadow-pink transition-transform active:scale-95"
    >
      <BagIcon className="size-[22px]" />
      {count ? (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-extrabold text-white ring-2 ring-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
