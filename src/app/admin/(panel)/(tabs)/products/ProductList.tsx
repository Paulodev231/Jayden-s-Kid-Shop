"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LAST_EDITED_KEY } from "@/app/admin/(panel)/products/shared";
import { buttonStyles } from "@/components/admin/button-styles";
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
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const added = Number(params.get("added")) || 0;
  const [lastEdited, setLastEdited] = useState<string | null>(null);
  const lastRow = useRef<HTMLLIElement>(null);

  // Point at the item she just came back from, so she never loses her place.
  useEffect(() => {
    try {
      // sessionStorage only exists in the browser: read once after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLastEdited(sessionStorage.getItem(LAST_EDITED_KEY));
    } catch {
      // private mode: no highlight, nothing else changes
    }
  }, []);
  useEffect(() => {
    if (lastEdited) lastRow.current?.scrollIntoView({ block: "center" });
  }, [lastEdited]);

  const addMany = (
    <Link href="/admin/products/bulk" className={`${buttonStyles.secondary} no-underline`}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="3" width="8" height="8" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
        <path d="M17 14v6M14 17h6" />
      </svg>
      Add many at once
    </Link>
  );

  if (!products.length) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-[24px] bg-white p-6 text-center shadow-soft ring-1 ring-line">
          <p className="font-extrabold">No products yet</p>
          <p className="mt-1 text-[15px] text-ink-muted">
            Tap <span className="font-bold">Add</span> for one item, or <span className="font-bold">Add many at once</span>{" "}
            to upload lots of photos and finish them later. New items stay hidden until you switch them on.
          </p>
        </div>
        {addMany}
      </div>
    );
  }

  const unfinished = products.filter((p) => p.missing.length).length;
  const onlyUnfinished = params.get("show") === "unfinished" && unfinished > 0;
  const q = query.trim().toLowerCase();
  const shown = products.filter(
    (p) => (!onlyUnfinished || p.missing.length) && (!q || p.name.toLowerCase().includes(q)),
  );
  const live = products.filter((p) => p.isActive).length;
  const setShow = (value: string) =>
    router.replace(value ? `${pathname}?show=${value}` : pathname, { scroll: false });

  return (
    <div className="flex flex-col gap-4">
      {addMany}
      {added ? (
        <p role="status" className="rounded-[20px] bg-blue-50 px-4 py-3 text-[15px] font-bold text-blue-700 ring-1 ring-blue-200">
          {added} item{added === 1 ? "" : "s"} added. Tap each one to give it a name, price and sizes.
        </p>
      ) : null}
      <p className="text-[15px] text-ink-muted">
        {live} of {products.length} shown in the shop
      </p>
      {unfinished ? (
        <div role="group" aria-label="Which products" className="grid grid-cols-2 gap-1 rounded-full bg-ink/5 p-1">
          {[
            { value: "", label: `All · ${products.length}`, active: !onlyUnfinished },
            { value: "unfinished", label: `To finish · ${unfinished}`, active: onlyUnfinished },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={tab.active}
              onClick={() => setShow(tab.value)}
              className={`min-h-11 rounded-full px-3 text-[15px] font-extrabold ${
                tab.active ? "bg-white text-ink shadow-soft" : "text-ink-muted"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      ) : null}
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
          <li
            key={p.id}
            ref={p.id === lastEdited ? lastRow : undefined}
            className={`relative rounded-[20px] bg-white p-3 shadow-soft ${
              p.id === lastEdited ? "ring-3 ring-pink-500" : "ring-1 ring-line"
            }`}
          >
            {p.id === lastEdited ? (
              <span className="absolute -top-2.5 right-4 rounded-full bg-pink-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                Just edited
              </span>
            ) : null}
            <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 text-ink no-underline">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-pink-50">
                {p.image ? (
                  <Image src={productImageUrl(p.image)} alt="" fill sizes="80px" className="object-cover" />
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
                    {p.stock === 0 ? "Sold out: 0 in stock" : `${p.stock} in stock`}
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
