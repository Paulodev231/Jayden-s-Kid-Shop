"use client";

import { formatFCFA } from "@/lib/money";

/**
 * FCFA amount input: digits only, numeric keypad, and the amount read back
 * as the customer will see it ("15 000 FCFA") so a missing zero is obvious.
 */
export function MoneyField({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder = "0",
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (digits: string) => void;
  placeholder?: string;
}) {
  const digits = value.replace(/\D/g, "");
  const amount = digits ? Number(digits) : null;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          className="h-13 w-full rounded-2xl border border-line bg-white pr-20 pl-4 text-lg font-extrabold tabular-nums outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          value={digits}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 8))}
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-ink-muted">
          FCFA
        </span>
      </div>
      <p className="text-sm text-ink-muted">
        {amount !== null && Number.isSafeInteger(amount) ? (
          <>
            Shown as <span className="font-bold text-ink">{formatFCFA(amount)}</span>
            {hint ? ` · ${hint}` : ""}
          </>
        ) : (
          hint
        )}
      </p>
    </div>
  );
}
