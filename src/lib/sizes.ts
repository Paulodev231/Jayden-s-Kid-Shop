/**
 * Sizes are set per product: an age range (years or months) and, optionally,
 * a height range in cm. The shop shows the age as the size label
 * ("3–4 ans" / "3–4 yrs"); these helpers write those labels and read them
 * back, so the admin can edit numbers rather than text.
 *
 * Each product keeps its sizes in its own private size group, named
 * PRIVATE_GROUP_PREFIX + product id (no database change was needed).
 */

export type AgeUnit = "years" | "months";

export const PRIVATE_GROUP_PREFIX = "product:";
export const privateGroupName = (productId: string) => `${PRIVATE_GROUP_PREFIX}${productId}`;
export const isPrivateGroup = (nameEn: string | null | undefined) => !!nameEn?.startsWith(PRIVATE_GROUP_PREFIX);

export const AGE_LIMITS: Record<AgeUnit, number> = { years: 16, months: 36 };
export const HEIGHT_LIMITS = { min: 30, max: 200 } as const;

/** "3–4 ans" / "3–4 yrs", "5 ans" / "5 yrs", "0–6 mois" / "0–6 months". */
export function ageLabel(from: number, to: number | null, unit: AgeUnit): { fr: string; en: string } {
  const span = to !== null && to !== from ? `${from}–${to}` : `${from}`;
  const plural = (to ?? from) > 1;
  if (unit === "months") return { fr: `${span} mois`, en: `${span} ${plural ? "months" : "month"}` };
  return { fr: `${span} ${plural ? "ans" : "an"}`, en: `${span} ${plural ? "yrs" : "yr"}` };
}

/** Reads a label written by ageLabel (French or English). Null if it isn't one. */
export function parseAgeLabel(label: string | null | undefined): { from: number; to: number | null; unit: AgeUnit } | null {
  const m = label?.trim().match(/^(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?\s*(ans?|mois|yrs?|years?|months?)$/i);
  if (!m) return null;
  const from = Number(m[1]);
  const to = m[2] !== undefined ? Number(m[2]) : null;
  const unit: AgeUnit = /^mo/i.test(m[3]) ? "months" : "years";
  return { from, to: to === from ? null : to, unit };
}

/** Sort key in months, so "6 mois" comes before "1 an" and "3–4 ans" before "5–6 ans". */
export function ageSortKey(label: { fr: string | null; en: string | null }): number {
  const age = parseAgeLabel(label.fr) ?? parseAgeLabel(label.en);
  if (!age) return Number.MAX_SAFE_INTEGER;
  const factor = age.unit === "years" ? 12 : 1;
  return age.from * factor * 100 + (age.to ?? age.from) * factor;
}

/** A size as stored, for the product editor. */
export type EditorSize = {
  optionId: string;
  labelFr: string | null;
  labelEn: string | null;
  heightMin: number | null;
  heightMax: number | null;
  stock: number;
};

/**
 * A size as typed in the product editor. Text fields hold what she typed.
 * `optionId` is the stored size it edits, if any. `oldLabel` keeps a size
 * whose name isn't an age (e.g. "Taille unique") until she types an age.
 */
export type SizeRow = {
  key: string;
  optionId: string | null;
  ageFrom: string;
  ageTo: string;
  unit: AgeUnit;
  heightMin: string;
  heightMax: string;
  stock: number;
  /** Stock when it was read from the database (a sale meanwhile isn't overwritten). */
  original: number;
  oldLabel: string | null;
};

export const MAX_SIZES = 20;

export function toSizeRow(s: EditorSize, key: string): SizeRow {
  const age = parseAgeLabel(s.labelFr) ?? parseAgeLabel(s.labelEn);
  return {
    key,
    optionId: s.optionId,
    ageFrom: age ? String(age.from) : "",
    ageTo: age?.to != null ? String(age.to) : "",
    unit: age?.unit ?? "years",
    heightMin: s.heightMin != null ? String(s.heightMin) : "",
    heightMax: s.heightMax != null ? String(s.heightMax) : "",
    stock: s.stock,
    original: s.stock,
    oldLabel: age ? null : s.labelFr || s.labelEn || null,
  };
}

/** The size after the last one: 3–4 years is followed by 5–6 years. */
export function nextSizeRow(last: SizeRow | undefined, key: string): SizeRow {
  const blank: SizeRow = {
    key,
    optionId: null,
    ageFrom: "",
    ageTo: "",
    unit: last?.unit ?? "years",
    heightMin: "",
    heightMax: "",
    stock: 0,
    original: 0,
    oldLabel: null,
  };
  const from = Number(last?.ageFrom);
  if (!last || last.ageFrom === "" || !Number.isInteger(from)) return blank;
  const to = last.ageTo === "" ? from : Number(last.ageTo);
  const span = Math.max(0, to - from);
  const nextFrom = to + 1;
  const nextTo = nextFrom + span;
  if (nextTo > AGE_LIMITS[blank.unit]) return blank;
  return { ...blank, ageFrom: String(nextFrom), ageTo: span ? String(nextTo) : "" };
}
