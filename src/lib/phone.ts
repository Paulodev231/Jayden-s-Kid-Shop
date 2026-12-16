/**
 * Cameroonian mobile numbers: 9 digits starting with 6. Customers type them
 * every way imaginable ("+237 6 71 25 04 47", "00237671250447", "671-250-447"),
 * so normalise first, then validate.
 */

/** Returns the bare 9-digit number, or null if it is not a valid CM mobile. */
export function normalizeCameroonPhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00237")) digits = digits.slice(5);
  else if (digits.startsWith("237") && digits.length === 12) digits = digits.slice(3);
  return /^6\d{8}$/.test(digits) ? digits : null;
}

/** "671250447" -> "671 25 04 47" (non-breaking spaces, so it never wraps). */
export function formatCameroonPhone(nineDigits: string): string {
  const d = nineDigits;
  return [d.slice(0, 3), d.slice(3, 5), d.slice(5, 7), d.slice(7, 9)].join(" ");
}

export function telHref(nineDigits: string): string {
  return `tel:+237${nineDigits}`;
}

/** wa.me link, optionally with a message typed in for the customer. */
export function whatsappHref(nineDigits: string, message?: string): string {
  const base = `https://wa.me/237${nineDigits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
