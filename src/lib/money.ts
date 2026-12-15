/**
 * Money is integer FCFA everywhere: 8500 means 8 500 FCFA. No floats, no
 * cents, no currency libraries.
 *
 * Formatted by hand rather than with Intl.NumberFormat: ICU versions differ
 * between Node, Android Chrome and Safari in the group separator they emit
 * (U+00A0 vs U+202F), and we want identical output on server and client.
 */

const NBSP = " ";

/** 8500 -> "8 500 FCFA" (both spaces non-breaking). */
export function formatFCFA(amount: number): string {
  if (!Number.isSafeInteger(amount)) {
    throw new Error(`FCFA amounts must be integers, got ${amount}`);
  }
  const sign = amount < 0 ? "-" : "";
  const digits = Math.abs(amount).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${sign}${grouped}${NBSP}FCFA`;
}
