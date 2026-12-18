"use client";

import { useCallback, useEffect, useState } from "react";
import { quoteCart, type QuoteLine } from "@/app/[lang]/shop-actions";
import { MAX_PER_LINE, cart, lineKey, type CartLine } from "@/lib/cart";

/**
 * Checks the cart against the database: current prices, stock and whether
 * each item is still for sale. Fixes the stored cart (price, quantity capped
 * at stock) and reports what changed. Results are keyed by lineKey (size and
 * colour); the colours of one size share its stock.
 */
export function useQuote(lines: CartLine[]) {
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [reduced, setReduced] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const ids = lines.map(lineKey).sort().join(",");

  const refresh = useCallback(async () => {
    const current = lines;
    if (!current.length) return;
    let result: Awaited<ReturnType<typeof quoteCart>>;
    try {
      result = await quoteCart(current.map((l) => ({ variantId: l.variantId, qty: Math.min(l.qty, 20), color: l.color })));
    } catch {
      return; // offline: keep what we have; checkout re-checks anyway
    }
    if (!result.ok) return;
    const byKey = new Map<string, QuoteLine>(result.lines.map((q) => [lineKey(q), q]));
    const gone = new Set<string>();
    const cut: Record<string, number> = {};
    // Stock left per size, used up line by line.
    const left = new Map<string, number>();
    const next = current.map((l) => {
      const key = lineKey(l);
      const q = byKey.get(key);
      const remaining = q ? (left.get(q.variantId) ?? q.stock) : 0;
      if (!q || !q.available || remaining <= 0) {
        gone.add(key);
        return l;
      }
      const max = Math.min(remaining, MAX_PER_LINE);
      left.set(q.variantId, remaining - Math.min(l.qty, max));
      if (l.qty > max) cut[key] = max;
      return {
        ...l,
        price: q.price,
        name: q.name,
        size: q.size,
        slug: q.slug,
        image: q.image,
        qty: Math.min(l.qty, max),
      };
    });
    if (JSON.stringify(next) !== JSON.stringify(current)) cart.replace(next);
    setUnavailable(gone);
    setReduced(cut);
    setChecked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-check when the set of items changes, not on every quantity tap
  }, [ids]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the server replies, not synchronously
    void refresh();
  }, [refresh]);

  return { unavailable, reduced, checked, refresh };
}
