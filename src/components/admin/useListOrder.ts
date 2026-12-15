"use client";

import { useState } from "react";

/**
 * Optimistic ordering for up/down lists: the row moves the moment she taps,
 * the server saves in the background, and a failure puts it back.
 * Follows the server's order again whenever fresh data arrives.
 */
export function useListOrder<T extends { id: string }>(items: T[]) {
  const serverKey = items.map((i) => i.id).join(",");
  const [local, setLocal] = useState<{ key: string; ids: string[] } | null>(null);

  const ids = local && local.key === serverKey ? local.ids : items.map((i) => i.id);
  const byId = new Map(items.map((i) => [i.id, i]));
  const ordered = ids.map((id) => byId.get(id)).filter((x): x is T => Boolean(x));

  return {
    ordered,
    ids,
    setIds: (next: string[]) => setLocal({ key: serverKey, ids: next }),
    reset: () => setLocal(null),
  };
}
