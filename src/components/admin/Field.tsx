import type { InputHTMLAttributes } from "react";

/**
 * Admin text field: label above, 52px tall input, 16px text (so iOS does not
 * zoom), one column. Everything the owner types goes through this.
 */
export function Field({
  label,
  hint,
  id,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        className="h-13 w-full rounded-2xl border border-line bg-white px-4 text-base text-ink outline-none transition-shadow placeholder:text-ink-muted/60 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
        {...input}
      />
      {hint ? <p className="text-sm text-ink-muted">{hint}</p> : null}
    </div>
  );
}
