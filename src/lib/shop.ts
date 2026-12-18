import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { type Bilingual, CATALOGUE_TAG } from "@/lib/catalogue";
import { getPublicSupabase } from "@/lib/supabase/public";

/**
 * Storefront data. Everything customers browse comes from one cached read of
 * the whole catalogue (about 30 products: a few KB). Pages pick what they
 * need from it, so the shop is served from the cache and a slow database
 * never slows a page down. Admin saves and new orders refresh it by tag.
 */

export type { Bilingual } from "@/lib/catalogue";

export type ShopSize = {
  variantId: string;
  optionId: string;
  label: Bilingual;
  stock: number;
};

export type ShopProduct = {
  id: string;
  slug: string;
  name: Bilingual;
  description: Bilingual;
  fabric: Bilingual;
  care: Bilingual;
  price: number;
  badge: "new" | "bestseller" | null;
  categoryId: string | null;
  /** Who it is for; "both" appears under girls and boys. */
  audience: Audience | null;
  sizeGroupId: string;
  /** Colours the buyer picks from; empty means no colour choice. */
  colors: string[];
  createdAt: string;
  images: { path: string; width: number | null; height: number | null }[];
  /** In size order (size_options.position), never alphabetical. */
  sizes: ShopSize[];
  inStock: boolean;
};

export type Audience = "girls" | "boys" | "both";
export const AUDIENCES = ["girls", "boys"] as const;

export type ShopCategory = { id: string; slug: string; name: Bilingual };

export type SizeGuideRow = {
  id: string;
  label: Bilingual;
  heightMin: number | null;
  heightMax: number | null;
  chest: number | null;
  waist: number | null;
};

export type SizeGroup = { id: string; name: Bilingual; options: SizeGuideRow[] };

export type Catalogue = {
  products: ShopProduct[];
  categories: ShopCategory[];
  sizeGroups: SizeGroup[];
};

export type ShopSettings = {
  shopName: string;
  address: string | null;
  city: string | null;
  phones: string[];
  email: string | null;
  /** 9-digit number for WhatsApp links, or null (buttons hidden). */
  whatsapp: string | null;
  freeDeliveryThreshold: number | null;
  orderExpiryMinutes: number;
  /** Only networks that have a number. The list drives all payment copy. */
  networks: { id: "mtn" | "orange"; name: string; number: string; payee: string | null }[];
};

export type DeliveryZone = {
  id: string;
  name: Bilingual;
  fee: number;
  eta: Bilingual;
};

const configured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const EMPTY: Catalogue = { products: [], categories: [], sizeGroups: [] };

export async function getCatalogue(): Promise<Catalogue> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("minutes");
  return loadCatalogue();
}

/**
 * Uncached read, for when the cached catalogue may be behind the database
 * (a build can reuse an older cache entry): call it only after `connection()`.
 */
export async function loadCatalogue(): Promise<Catalogue> {
  if (!configured()) return EMPTY;

  const db = getPublicSupabase();
  const [products, categories, groups] = await Promise.all([
    db
      .from("products")
      .select(
        // `*` rather than a column list: the shop keeps working (and Vercel
        // keeps building) on a database that hasn't had the latest
        // schema.sql yet. A missing column is just undefined.
        "*, product_images(storage_path, position, width, height), product_variants(id, stock, size_option_id)",
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    db.from("categories").select("id, slug, name_fr, name_en").eq("is_active", true).order("position"),
    db
      .from("size_groups")
      .select("id, name_fr, name_en, size_options(id, label_fr, label_en, position, height_min_cm, height_max_cm, chest_cm, waist_cm)")
      .order("position"),
  ]);
  // Throwing keeps the previous cached catalogue on the site (and stops a
  // Vercel build, so the working version stays live).
  for (const result of [products, categories, groups]) {
    if (result.error && /does not exist|could not find/i.test(result.error.message)) {
      throw new Error(
        `The database is older than this code (${result.error.message}). ` +
          "Run supabase/schema.sql again in Supabase (README step 3), then redeploy in Vercel.",
      );
    }
  }
  if (products.error) throw new Error(`catalogue: ${products.error.message}`);
  if (categories.error) throw new Error(`categories: ${categories.error.message}`);
  if (groups.error) throw new Error(`sizes: ${groups.error.message}`);

  const options = new Map<string, { position: number; label: Bilingual }>();
  const sizeGroups: SizeGroup[] = groups.data.map((g) => {
    const sorted = [...g.size_options].sort((a, b) => a.position - b.position);
    for (const o of sorted) options.set(o.id, { position: o.position, label: { fr: o.label_fr, en: o.label_en } });
    return {
      id: g.id,
      name: { fr: g.name_fr, en: g.name_en },
      options: sorted.map((o) => ({
        id: o.id,
        label: { fr: o.label_fr, en: o.label_en },
        heightMin: o.height_min_cm,
        heightMax: o.height_max_cm,
        chest: o.chest_cm,
        waist: o.waist_cm,
      })),
    };
  });

  return {
    categories: categories.data.map((c) => ({ id: c.id, slug: c.slug, name: { fr: c.name_fr, en: c.name_en } })),
    sizeGroups,
    // A shown product always has a price and sizes (products_ready_to_show
    // in schema.sql); the filter keeps the types honest.
    products: products.data.flatMap((p) => {
      if (p.price === null || p.size_group_id === null) return [];
      const { price, size_group_id } = p;
      const sizes = p.product_variants
        .filter((v) => options.has(v.size_option_id))
        .map((v) => ({
          variantId: v.id,
          optionId: v.size_option_id,
          label: options.get(v.size_option_id)!.label,
          stock: v.stock,
          position: options.get(v.size_option_id)!.position,
        }))
        .sort((a, b) => a.position - b.position)
        .map((s) => ({ variantId: s.variantId, optionId: s.optionId, label: s.label, stock: s.stock }));
      return [{
        id: p.id,
        slug: p.slug,
        name: { fr: p.name_fr, en: p.name_en },
        description: { fr: p.description_fr, en: p.description_en },
        fabric: { fr: p.fabric_fr, en: p.fabric_en },
        care: { fr: p.care_fr, en: p.care_en },
        price,
        badge: p.badge === "new" || p.badge === "bestseller" ? p.badge : null,
        categoryId: p.category_id,
        audience: p.audience === "girls" || p.audience === "boys" || p.audience === "both" ? p.audience : null,
        sizeGroupId: size_group_id,
        // Undefined on a database without the latest schema.sql.
        colors: Array.isArray(p.colors) ? p.colors : [],
        createdAt: p.created_at,
        images: [...p.product_images]
          .sort((a, b) => a.position - b.position)
          .map((i) => ({ path: i.storage_path, width: i.width, height: i.height })),
        sizes,
        inStock: sizes.some((s) => s.stock > 0),
      }];
    }),
  };
}

export async function getShopSettings(): Promise<ShopSettings> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  const fallback: ShopSettings = {
    shopName: "Jayden's Kids Shop",
    address: null,
    city: null,
    phones: [],
    email: null,
    whatsapp: null,
    freeDeliveryThreshold: null,
    orderExpiryMinutes: 1440,
    networks: [],
  };
  if (!configured()) return fallback;

  const { data, error } = await getPublicSupabase().from("store_settings").select("*").eq("id", true).maybeSingle();
  if (error) throw new Error(`settings: ${error.message}`);
  if (!data) return fallback;

  const networks: ShopSettings["networks"] = [];
  if (data.mtn_momo_number) {
    networks.push({ id: "mtn", name: "MTN Mobile Money", number: data.mtn_momo_number, payee: data.mtn_payee_name });
  }
  if (data.orange_money_number) {
    networks.push({ id: "orange", name: "Orange Money", number: data.orange_money_number, payee: data.orange_payee_name });
  }
  return {
    shopName: data.shop_name,
    address: data.address,
    city: data.city,
    phones: data.contact_phones,
    email: data.shop_email,
    whatsapp: data.whatsapp_number,
    freeDeliveryThreshold: data.free_delivery_threshold,
    orderExpiryMinutes: data.order_expiry_minutes,
    networks,
  };
}

export async function getDeliveryZones(): Promise<DeliveryZone[]> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  if (!configured()) return [];
  const { data, error } = await getPublicSupabase()
    .from("delivery_zones")
    .select("id, name_fr, name_en, fee, eta_fr, eta_en")
    .eq("is_active", true)
    .order("position");
  if (error) throw new Error(`zones: ${error.message}`);
  return data.map((z) => ({
    id: z.id,
    name: { fr: z.name_fr, en: z.name_en },
    fee: z.fee,
    eta: { fr: z.eta_fr, en: z.eta_en },
  }));
}
