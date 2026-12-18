"use client";

import { useSyncExternalStore } from "react";
import type { Bilingual } from "@/lib/catalogue";

/**
 * The cart lives in this phone's storage: no account, no server round trip to
 * add an item, survives closing the browser. It only ever holds ids and
 * quantities that matter; names and prices are kept for display and are
 * re-read from the database at checkout (prices from the browser are never
 * trusted).
 */

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: Bilingual;
  size: Bilingual;
  /** The buyer's preferred colour, or null when the item has no colours. */
  color: string | null;
  price: number;
  image: string | null;
  qty: number;
};

export const MAX_PER_LINE = 10;
const KEY = "jks:cart:v1";

/** One line per size and colour: the same size in two colours is two lines. */
export const lineKey = (l: { variantId: string; color?: string | null }) => `${l.variantId}|${l.color ?? ""}`;
const EMPTY: CartLine[] = [];
const UUID = /^[0-9a-f-]{36}$/;

let cache: CartLine[] | null = null;
const listeners = new Set<() => void>();

function isLine(x: unknown): x is CartLine {
  const l = x as CartLine;
  return (
    !!l &&
    typeof l.variantId === "string" &&
    UUID.test(l.variantId) &&
    typeof l.productId === "string" &&
    typeof l.slug === "string" &&
    Number.isInteger(l.price) &&
    Number.isInteger(l.qty) &&
    l.qty > 0 &&
    (l.color === undefined || l.color === null || typeof l.color === "string")
  );
}

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    // Carts saved before colours existed have no `color`: read it as none.
    cache = Array.isArray(parsed) ? parsed.filter(isLine).slice(0, 50).map((l) => ({ ...l, color: l.color ?? null })) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Private mode or full storage: the cart still works for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** How many of this size are in the cart, whatever the colour (they share its stock). */
export function qtyOfSize(lines: CartLine[], variantId: string): number {
  return lines.reduce((n, l) => (l.variantId === variantId ? n + l.qty : n), 0);
}

/** Cart lines; empty during server rendering and the first paint. */
export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((n, l) => n + l.qty, 0);
}

export const cart = {
  /**
   * Adds qty, capped at `max` (stock of the size, shared by its colours) and
   * MAX_PER_LINE. Returns the added amount.
   */
  add(line: Omit<CartLine, "qty">, qty: number, max: number): number {
    const lines = read();
    const key = lineKey(line);
    const existing = lines.find((l) => lineKey(l) === key);
    const current = existing?.qty ?? 0;
    const others = qtyOfSize(lines, line.variantId) - current;
    const next = Math.min(current + qty, max - others, MAX_PER_LINE);
    if (next <= current) return 0;
    write(
      existing
        ? lines.map((l) => (lineKey(l) === key ? { ...l, ...line, qty: next } : l))
        : [...lines, { ...line, qty: next }],
    );
    return next - current;
  },
  setQty(key: string, qty: number) {
    const q = Math.max(1, Math.min(MAX_PER_LINE, Math.floor(qty)));
    write(read().map((l) => (lineKey(l) === key ? { ...l, qty: q } : l)));
  },
  remove(key: string) {
    write(read().filter((l) => lineKey(l) !== key));
  },
  /** Applies what the server says is true now (price, stock, availability). */
  replace(lines: CartLine[]) {
    write(lines);
  },
  clear() {
    write(EMPTY);
  },
};
