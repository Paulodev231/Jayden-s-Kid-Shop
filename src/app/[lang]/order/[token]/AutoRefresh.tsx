"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** While waiting on the shop, re-check the status every minute (page visible only). */
export function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
