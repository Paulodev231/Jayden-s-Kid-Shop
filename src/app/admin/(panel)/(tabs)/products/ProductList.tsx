"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { setProductActive } from "@/app/admin/product-actions";
import { ErrorNote, NETWORK_ERROR, Toggle } from "@/components/admin/ui";
import { productImageUrl } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";
import { useSafeAction } from "@/lib/use-safe-action";

type Row = {
  id: string;
  name: string;
  price: number | null;
  isActive: boolean;
  category: string | null;
  audience: string | null;
  /** What it still needs before it can be shown: photo, name, price, sizes. */
  missing: string[];
  image: string | null;
  photos: number;
  stock: number;
};

export function ProductList({ products }: { products: Row[] }) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const toggle = useSafeAction(setProductActive);

  if (!products.length) {
    return (
      <div className="rounded-[24px] bg-white p-6 text-center shadow-soft ring-1 ring-line">
        <p className="font-extrabold">No products yet</p>
        <p className="mt-1 text-[15px] text-ink-muted">
          Tap <span className="font-bold">Add</span> to create the first one. It stays hidden until you switch it on.
        </p>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const shown = q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products;
  const unfinished = products.filter((p) => p.missing.length).length;
  const live = products.filter((p) => p.isActive).length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[15px] text-ink-muted">
        {live} of {products.length} shown in the shop
        {unfinished ? ` · ${unfinished} to finish` : ""}
      </p>
      {products.length > 8 ? (
        <input
          type="search"
          aria-label="Search products"
          placeholder="Search by name"
          className="h-12 w-full rounded-full border border-line bg-white px-5 text-base outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      ) : null}
      <ErrorNote>{error}</ErrorNote>
      <ul className="flex flex-col gap-3">
        {shown.map((p) => (
          <li key={p.id} className="rounded-[20px] bg-white p-3 shadow-soft ring-1 ring-line">
            <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 text-ink no-underline">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-pink-50">
                {p.image ? (
                  <Image src={productImageUrl(p.image)} alt="" fill sizes="64px" className="object-cover" />
                ) : (
                  <span className="grid size-full place-items-center text-xs font-bold text-pink-700">No photo</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`truncate font-extrabold ${p.name ? "" : "text-ink-muted"}`}>{p.name || "No name yet"}</p>
                <p className="text-[15px] font-bold tabular-nums">{p.price ? formatFCFA(p.price) : "No price yet"}</p>
                {p.missing.length ? (
                  <p className="truncate text-sm font-bold text-pink-700">To finish: {p.missing.join(", ")}</p>
                ) : (
                  <p className={`truncate text-sm ${p.stock === 0 ? "font-bold text-pink-700" : "text-ink-muted"}`}>
                    {p.stock === 0 ? "Sold out" : `${p.stock} in stock`}
                    {p.audience ? ` · ${p.audience}` : ""}
                    {p.category ? ` · ${p.category}` : ""}
                  </p>
                )}
              </div>
              <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-ink-muted" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </Link>
            <div className="mt-2 border-t border-line pt-1">
              <Toggle
                label={p.isActive ? "Shown in the shop" : "Hidden from the shop"}
                checked={p.isActive}
                disabled={toggle.pending || (!p.isActive && p.missing.length > 0)}
                onChange={async (next) => {
                  setError(null);
                  const result = await toggle.run(p.id, next);
                  if (!result) setError(NETWORK_ERROR);
                  else if (!result.ok) setError(`${p.name}: ${result.error}`);
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      {q && !shown.length ? <p className="text-center text-ink-muted">No product matches “{query}”.</p> : null}
    </div>
  );
}
