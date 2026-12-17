"use client";

/**
 * Admin building blocks. Phone first: every tap target is at least 44px,
 * text inputs are 16px (no iOS zoom), one column.
 */

import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { buttonStyles } from "./button-styles";

// ---------------------------------------------------------------- buttons

export { buttonStyles };

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return <button type={type} className={`${buttonStyles[variant]} ${className}`} {...props} />;
}

/** Square 44px icon button (up/down arrows, edit...). Always has a label. */
export function IconButton({
  label,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-full text-ink-muted ring-1 ring-line transition-colors hover:bg-surface disabled:opacity-30 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- fields

const inputClass =
  "w-full rounded-2xl border border-line bg-white px-4 text-base text-ink outline-none transition-shadow placeholder:text-ink-muted/60 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

export function TextArea({
  label,
  hint,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <textarea id={id} rows={3} className={`${inputClass} py-3 leading-relaxed`} {...props} />
      {hint ? <p className="text-sm text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function Select({
  label,
  hint,
  id,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: ReactNode; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <select id={id} className={`${inputClass} h-13 appearance-none bg-white`} {...props}>
        {children}
      </select>
      {hint ? <div className="text-sm text-ink-muted">{hint}</div> : null}
    </div>
  );
}

/** On/off switch. A real checkbox underneath, so it works with screen readers. */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
  hideLabel = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  hideLabel?: boolean;
}) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 has-disabled:cursor-not-allowed">
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden="true"
        className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-blue-600 peer-focus-visible:ring-4 peer-focus-visible:ring-blue-200 peer-disabled:opacity-50 after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
      <span className={hideLabel ? "sr-only" : "text-[15px] font-bold"}>{label}</span>
    </label>
  );
}

/** - [ n ] + for stock. Big buttons; the number can also be typed. */
export function Stepper({
  value,
  onChange,
  label,
  min = 0,
  max = 9999,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min?: number;
  max?: number;
}) {
  const set = (n: number) => onChange(Math.max(min, Math.min(max, n)));
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <IconButton label={`Decrease ${label}`} onClick={() => set(value - 1)} disabled={value <= min}>
        <span className="text-xl leading-none font-extrabold">−</span>
      </IconButton>
      <input
        aria-label={label}
        inputMode="numeric"
        className="h-11 w-16 rounded-xl border border-line text-center text-lg font-extrabold tabular-nums outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
        value={String(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "");
          set(digits ? Number(digits) : 0);
        }}
        onFocus={(e) => e.target.select()}
      />
      <IconButton label={`Increase ${label}`} onClick={() => set(value + 1)} disabled={value >= max}>
        <span className="text-xl leading-none font-extrabold">+</span>
      </IconButton>
    </div>
  );
}

// ---------------------------------------------------------------- feedback

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-2xl bg-pink-50 px-4 py-3 text-sm font-semibold text-pink-700">
      {children}
    </p>
  );
}

export const NETWORK_ERROR =
  "No connection to the server. Nothing was lost: check your data or Wi-Fi and tap Save again.";

// ---------------------------------------------------------------- sheet

/**
 * Bottom sheet built on the native <dialog>: focus trapping, Escape and the
 * back gesture come for free; no library. Slides up from the bottom on a
 * phone, centred card on a wide screen.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="sheet-title"
      className="m-0 mt-auto w-full max-w-none rounded-t-[28px] bg-white p-0 text-ink shadow-soft backdrop:bg-ink/40 sm:m-auto sm:max-w-lg sm:rounded-[28px]"
    >
      {open ? (
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <h2 id="sheet-title" className="text-xl font-extrabold tracking-tight">
              {title}
            </h2>
            <IconButton label="Close" onClick={onClose}>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </IconButton>
          </div>
          <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}

// ---------------------------------------------------------------- icons

export function ArrowUp() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 14 6-6 6 6" />
    </svg>
  );
}

export function ArrowDown() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 10 6 6 6-6" />
    </svg>
  );
}

export function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** Up/down pair for reordering lists. Dragging is miserable on a phone. */
export function MoveButtons({
  onUp,
  onDown,
  isFirst,
  isLast,
  name,
  disabled,
}: {
  onUp: () => void;
  onDown: () => void;
  isFirst: boolean;
  isLast: boolean;
  name: string;
  disabled?: boolean;
}) {
  return (
    <>
      <IconButton label={`Move ${name} up`} onClick={onUp} disabled={disabled || isFirst}>
        <ArrowUp />
      </IconButton>
      <IconButton label={`Move ${name} down`} onClick={onDown} disabled={disabled || isLast}>
        <ArrowDown />
      </IconButton>
    </>
  );
}

/** Returns ids with the item at `index` swapped one step up (-1) or down (+1). */
export function moved(ids: string[], index: number, direction: -1 | 1): string[] {
  const target = index + direction;
  if (target < 0 || target >= ids.length) return ids;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
