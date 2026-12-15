"use client";

import { useEffect } from "react";
import { Button } from "./ui";

/**
 * Sticky bar at the bottom of long forms: the Save button is always under
 * her thumb, with a one-line status. Also warns before leaving the page
 * with unsaved changes.
 */
export function SaveBar({
  dirty,
  pending,
  status,
  label = "Save",
  disabled,
  onSave,
}: {
  dirty: boolean;
  pending: boolean;
  status?: { tone: "ok" | "error" | "info"; text: string } | null;
  label?: string;
  disabled?: boolean;
  onSave: () => void;
}) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const tone =
    status?.tone === "error" ? "text-pink-700" : status?.tone === "ok" ? "text-blue-600" : "text-ink-muted";

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
        <p role="status" aria-live="polite" className={`min-w-0 flex-1 text-sm font-semibold ${tone}`}>
          {status?.text ?? (dirty ? "Unsaved changes" : "All changes saved")}
        </p>
        <Button onClick={onSave} disabled={pending || disabled} className="min-w-28">
          {pending ? "Saving…" : label}
        </Button>
      </div>
    </div>
  );
}
