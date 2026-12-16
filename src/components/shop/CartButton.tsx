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
      className="btn-primary relative grid size-12 shrink-0 place-items-center rounded-full no-underline transition-transform active:scale-95"
    >
      <BagIcon className="size-[22px]" />
      {count ? (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-night px-1 text-[11px] font-extrabold text-white ring-2 ring-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
