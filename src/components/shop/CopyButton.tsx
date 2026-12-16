"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";

/** One tap copies `value`. Falls back for old Android browsers. */
export function CopyButton({
  value,
  label,
  copied,
  ariaLabel,
  className = "",
}: {
  value: string;
  label: string;
  copied: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  async function copy() {
    const text = value === "@url" ? window.location.href : value;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={ariaLabel ? `${ariaLabel}${done ? ` (${copied})` : ""}` : undefined}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] font-extrabold transition-colors ${
        done ? "bg-blue-600 text-white" : "bg-white text-blue-700 shadow-soft ring-1 ring-blue-200"
      } ${className}`}
    >
      {done ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
      <span aria-live="polite">{done ? copied : label}</span>
    </button>
  );
}
