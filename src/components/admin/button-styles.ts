/**
 * Button classes, in a plain module so Server Components can use them on
 * links too. (Values exported from a "use client" file reach Server
 * Components as references, not strings.)
 */

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-extrabold transition-transform active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export const buttonStyles = {
  primary: `${base} bg-pink-500 text-white shadow-pink`,
  secondary: `${base} bg-white text-ink ring-1 ring-line`,
  danger: `${base} bg-white text-pink-700 ring-1 ring-pink-200`,
  ghost: `${base} text-blue-600`,
};
