"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { claimPayment } from "@/app/[lang]/shop-actions";
import { useSafeAction } from "@/lib/use-safe-action";

export function ClaimButton({ token, label, sending, error }: { token: string; label: string; sending: string; error: string }) {
  const router = useRouter();
  const claim = useSafeAction(claimPayment);
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={claim.pending}
        onClick={async () => {
          setFailed(false);
          const result = await claim.run(token);
          if (!result) return setFailed(true);
          // Claimed, or the status already moved on: show the current state.
          router.refresh();
        }}
        className="min-h-14 rounded-full bg-pink-500 px-6 text-lg font-extrabold text-white shadow-pink transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        {claim.pending ? sending : label}
      </button>
      {failed ? (
        <p role="alert" className="text-center font-bold text-pink-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
