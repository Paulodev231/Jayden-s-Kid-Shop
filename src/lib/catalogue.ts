import { supabaseUrl } from "@/lib/env";

/** Storage bucket holding product photos (see supabase/schema.sql). */
/** "Add many": photos (= new products) per batch. */
export const MAX_BULK_PRODUCTS = 30;
/** Colours per product (also checked in schema.sql). */
export const MAX_COLORS = 12;

export const PRODUCT_IMAGES_BUCKET = "product-images";

/**
 * Cache tag for everything the storefront reads (products, sizes, categories,
 * delivery zones, settings). Admin saves call updateTag(CATALOGUE_TAG) so the
 * shop shows the change straight away.
 */
export const CATALOGUE_TAG = "catalogue";

export function productImageUrl(storagePath: string): string {
  return `${supabaseUrl()}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${storagePath}`;
}

/** Display name with fallback to the other language, never empty. */
export function pick(
  fr: string | null | undefined,
  en: string | null | undefined,
  prefer: "fr" | "en" = "en",
): string {
  const first = prefer === "en" ? en : fr;
  const second = prefer === "en" ? fr : en;
  return first?.trim() || second?.trim() || "";
}

export type Bilingual = { fr: string | null; en: string | null };

/** Bilingual field in the visitor's language, falling back to the other. */
export function tx(value: Bilingual, locale: "fr" | "en"): string {
  return pick(value.fr, value.en, locale);
}
