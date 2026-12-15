"use client";

import { useCallback, useEffect, useState } from "react";
import { quoteCart, type QuoteLine } from "@/app/[lang]/shop-actions";
import { MAX_PER_LINE, cart, type CartLine } from "@/lib/cart";

/**
 * Checks the cart against the database: current prices, stock and whether
 * each item is still for sale. Fixes the stored cart (price, quantity capped
 * at stock) and reports what changed.
 */
export function useQuote(lines: CartLine[]) {
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [reduced, setReduced] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const ids = lines.map((l) => l.variantId).sort().join(",");

  const refresh = useCallback(async () => {
    const current = lines;
    if (!current.length) return;
    let result: Awaited<ReturnType<typeof quoteCart>>;
    try {
      result = await quoteCart(current.map((l) => ({ variantId: l.variantId, qty: Math.min(l.qty, 20) })));
    } catch {
      return; // offline: keep what we have; checkout re-checks anyway
    }
    if (!result.ok) return;
    const byId = new Map<string, QuoteLine>(result.lines.map((q) => [q.variantId, q]));
    const gone = new Set<string>();
    const cut: Record<string, number> = {};
    const next = current.map((l) => {
      const q = byId.get(l.variantId);
      if (!q || !q.available) {
        gone.add(l.variantId);
        return l;
      }
      const max = Math.min(q.stock, MAX_PER_LINE);
      if (l.qty > max) cut[l.variantId] = max;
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
