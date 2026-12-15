/**
 * Input checking for Server Actions. Everything arriving from the browser is
 * untrusted, even when the form already checked it. Messages are written for
 * the shop owner (admin is English), not for developers.
 */

export class InvalidInput extends Error {}

/** Trimmed string; "" becomes null unless required. */
export function text(
  value: unknown,
  label: string,
  { max = 200, required = false }: { max?: number; required?: boolean } = {},
): string | null {
  if (value !== null && value !== undefined && typeof value !== "string") {
    throw new InvalidInput(`${label}: invalid value.`);
  }
  const trimmed = (value ?? "").trim();
  if (!trimmed) {
    if (required) throw new InvalidInput(`${label} is required.`);
    return null;
  }
  if (trimmed.length > max) throw new InvalidInput(`${label} is too long (max ${max} characters).`);
  return trimmed;
}

/** Whole number in range. Accepts "15 000" style input. null if optional and empty. */
export function int(
  value: unknown,
  label: string,
  { min, max, required = true }: { min: number; max: number; required?: boolean },
): number | null {
  const raw = typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
  const cleaned = raw.replace(/[\s  ]/g, "");
  if (!cleaned) {
    if (required) throw new InvalidInput(`${label} is required.`);
    return null;
  }
  if (!/^-?\d+$/.test(cleaned)) throw new InvalidInput(`${label} must be a whole number.`);
  const n = Number(cleaned);
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    throw new InvalidInput(`${label} must be between ${min} and ${max}.`);
  }
  return n;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function uuid(value: unknown, label = "Item"): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new InvalidInput(`${label}: invalid id.`);
  return value.toLowerCase();
}

export function uuidOrNull(value: unknown, label = "Item"): string | null {
  if (value === null || value === undefined || value === "") return null;
  return uuid(value, label);
}

export function bool(value: unknown): boolean {
  return value === true;
}

export function uuidList(value: unknown, label = "List"): string[] {
  if (!Array.isArray(value) || value.length > 500) throw new InvalidInput(`${label}: invalid list.`);
  return value.map((v) => uuid(v, label));
}
