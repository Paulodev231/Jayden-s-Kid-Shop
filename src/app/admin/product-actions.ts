"use server";

import { updateTag } from "next/cache";
import { type ActionFailure, type ActionResult, dbFailure, guarded } from "@/lib/admin-result";
import { requireAdmin } from "@/lib/auth";
import { CATALOGUE_TAG, MAX_BULK_PRODUCTS, PRODUCT_IMAGES_BUCKET } from "@/lib/catalogue";
import { slugify } from "@/lib/slug";
import { getServerSupabase } from "@/lib/supabase/server";
import { InvalidInput, bool, int, text, uuid, uuidOrNull } from "@/lib/validate";

const MAX_PHOTOS = 12;
const IMAGE_PATH = /^products\/[0-9a-f-]{36}\/[A-Za-z0-9_-]+\.(webp|jpg)$/;
const BADGES = ["", "new", "bestseller"] as const;
const AUDIENCES = ["", "girls", "boys", "both"] as const;

export type SaveProductResult =
  | ActionFailure
  | {
      ok: true;
      id: string;
      stock: Record<string, number>;
      imagePaths: string[];
      cleanupFailed: boolean;
    };

/**
 * Creates or updates a product with its stock per size and its photos, in
 * one database transaction (save_product in schema.sql). Everything from the
 * browser is checked again here.
 *
 * Only a photo or a name is needed to save: the rest can be added later. A
 * product needs a name, a price, sizes and a photo before it can be shown.
 */
export async function saveProduct(input: Record<string, unknown>): Promise<SaveProductResult> {
  return guarded(async () => {
    await requireAdmin();

    const id = uuid(input.id, "Product");
    const name_fr = text(input.name_fr, "Name (French)", { max: 120 });
    const name_en = text(input.name_en, "Name (English)", { max: 120 });

    const price = int(input.price, "Price", { min: 1, max: 10_000_000, required: false });
    const category_id = uuidOrNull(input.category_id, "Category");
    const size_group_id = uuidOrNull(input.size_group_id, "Size group");

    const badge = typeof input.badge === "string" ? input.badge : "";
    if (!(BADGES as readonly string[]).includes(badge)) throw new InvalidInput("Badge: invalid value.");
    const audience = typeof input.audience === "string" ? input.audience : "";
    if (!(AUDIENCES as readonly string[]).includes(audience)) throw new InvalidInput("Girls or boys: invalid value.");

    if (!Array.isArray(input.stock) || input.stock.length > 60) throw new InvalidInput("Stock: invalid list.");
    const stock = input.stock.map((row: unknown) => {
      const r = (row ?? {}) as Record<string, unknown>;
      return {
        size_option_id: uuid(r.size_option_id, "Size"),
        stock: int(r.stock, "Stock", { min: 0, max: 9999 })!,
        original: int(r.original, "Stock", { min: 0, max: 9999 })!,
      };
    });

    if (!Array.isArray(input.images) || input.images.length > MAX_PHOTOS) {
      throw new InvalidInput(`At most ${MAX_PHOTOS} photos per product.`);
    }
    const images = input.images.map((row: unknown) => {
      const r = (row ?? {}) as Record<string, unknown>;
      const storage_path = typeof r.storage_path === "string" ? r.storage_path : "";
      if (!IMAGE_PATH.test(storage_path) || !storage_path.startsWith(`products/${id}/`)) {
        throw new InvalidInput("A photo didn't upload correctly. Remove it and add it again.");
      }
      return {
        storage_path,
        width: int(r.width, "Photo width", { min: 1, max: 10000, required: false }),
        height: int(r.height, "Photo height", { min: 1, max: 10000, required: false }),
      };
    });

    if (!name_fr && !name_en && images.length === 0) {
      throw new InvalidInput("Add a photo or a name first.");
    }
    if (!size_group_id && stock.length) throw new InvalidInput("Choose the size group for this stock.");

    const is_active = bool(input.is_active);
    if (is_active) {
      const missing = [
        images.length ? null : "a photo",
        name_fr || name_en ? null : "a name",
        price ? null : "a price",
        size_group_id ? null : "sizes",
      ].filter(Boolean);
      if (missing.length) {
        throw new InvalidInput(`To show it in the shop, add ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")}.`);
      }
    }

    const supabase = await getServerSupabase();

    // The sizes must be exactly the ones in the chosen group.
    if (size_group_id) {
      const { data: options, error: optionsError } = await supabase
        .from("size_options")
        .select("id")
        .eq("size_group_id", size_group_id);
      if (optionsError) return dbFailure(optionsError);
      const allowed = new Set(options.map((o) => o.id));
      if (stock.some((s) => !allowed.has(s.size_option_id))) {
        throw new InvalidInput("The sizes changed while you were editing. Reload the page and check the stock.");
      }
    }

    const { data, error } = await supabase.rpc("save_product", {
      p: {
        id,
        slug: slugify(name_fr ?? name_en ?? "", "produit"),
        name_fr,
        name_en,
        description_fr: text(input.description_fr, "Description (French)", { max: 2000 }),
        description_en: text(input.description_en, "Description (English)", { max: 2000 }),
        fabric_fr: text(input.fabric_fr, "Fabric (French)", { max: 300 }),
        fabric_en: text(input.fabric_en, "Fabric (English)", { max: 300 }),
        care_fr: text(input.care_fr, "Care (French)", { max: 300 }),
        care_en: text(input.care_en, "Care (English)", { max: 300 }),
        category_id,
        size_group_id,
        price,
        badge,
        audience,
        is_active,
        stock,
        images,
      },
    });
    if (error) return dbFailure(error);

    // Photos she removed: the rows are gone, now delete the files.
    const removed = ((data as { removed_paths?: string[] } | null)?.removed_paths ?? []).filter((p) =>
      p.startsWith(`products/${id}/`),
    );
    let cleanupFailed = false;
    if (removed.length) {
      const { error: removeError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(removed);
      if (removeError) {
        console.error("[admin] photo cleanup failed", removeError.message);
        cleanupFailed = true;
      }
    }

    const { data: variants } = await supabase
      .from("product_variants")
      .select("size_option_id, stock")
      .eq("product_id", id);

    updateTag(CATALOGUE_TAG);
    return {
      ok: true,
      id,
      stock: Object.fromEntries((variants ?? []).map((v) => [v.size_option_id, v.stock])),
      imagePaths: images.map((i) => i.storage_path),
      cleanupFailed,
    };
  });
}

/**
 * "Add many": one hidden, unfinished product per photo, to be finished later.
 * Each item's id was chosen in the browser so its photo could upload into the
 * product's own folder first. save_product is keyed on that id, so sending the
 * same list again after a dropped connection creates nothing twice.
 */
export async function createProducts(input: Record<string, unknown>): Promise<ActionFailure | { ok: true; ids: string[] }> {
  return guarded(async () => {
    await requireAdmin();
    if (!Array.isArray(input.items) || input.items.length === 0) throw new InvalidInput("Add at least one photo.");
    if (input.items.length > MAX_BULK_PRODUCTS) throw new InvalidInput(`At most ${MAX_BULK_PRODUCTS} at a time.`);

    const audience = typeof input.audience === "string" ? input.audience : "";
    if (!(AUDIENCES as readonly string[]).includes(audience)) throw new InvalidInput("Girls or boys: invalid value.");
    const category_id = uuidOrNull(input.category_id, "Category");

    const items = input.items.map((row: unknown) => {
      const r = (row ?? {}) as Record<string, unknown>;
      const id = uuid(r.id, "Product");
      const image = (r.image ?? {}) as Record<string, unknown>;
      const storage_path = typeof image.storage_path === "string" ? image.storage_path : "";
      if (!IMAGE_PATH.test(storage_path) || !storage_path.startsWith(`products/${id}/`)) {
        throw new InvalidInput("A photo didn't upload correctly. Remove it and add it again.");
      }
      return {
        id,
        image: {
          storage_path,
          width: int(image.width, "Photo width", { min: 1, max: 10000, required: false }),
          height: int(image.height, "Photo height", { min: 1, max: 10000, required: false }),
        },
      };
    });
    if (new Set(items.map((i) => i.id)).size !== items.length) throw new InvalidInput("The same photo was sent twice.");

    const supabase = await getServerSupabase();
    // Newest first in the Products list: create the last photo first, so the
    // list keeps the order she picked them in.
    const ids: string[] = [];
    for (const item of [...items].reverse()) {
      // Already created by an earlier try: leave it (and any edits) alone.
      const { data: existing } = await supabase.from("products").select("id").eq("id", item.id).maybeSingle();
      if (!existing) {
        const { error } = await supabase.rpc("save_product", {
          p: {
            id: item.id,
            slug: "produit",
            audience,
            category_id,
            is_active: false,
            stock: [],
            images: [item.image],
          },
        });
        if (error) {
          if (ids.length) updateTag(CATALOGUE_TAG);
          return dbFailure(error);
        }
      }
      ids.push(item.id);
    }
    updateTag(CATALOGUE_TAG);
    return { ok: true, ids: ids.reverse() };
  });
}

/** Show or hide from the product list. */
export async function setProductActive(id: unknown, active: unknown): Promise<ActionResult> {
  return guarded(async () => {
    await requireAdmin();
    const productId = uuid(id, "Product");
    const supabase = await getServerSupabase();
    if (bool(active)) {
      const { count } = await supabase
        .from("product_images")
        .select("*", { count: "exact", head: true })
        .eq("product_id", productId);
      if (!count) throw new InvalidInput("Add at least one photo before showing this product in the shop.");
      const { data: product } = await supabase
        .from("products")
        .select("name_fr, name_en, price, size_group_id")
        .eq("id", productId)
        .maybeSingle();
      if (product && (!product.price || !product.size_group_id || !(product.name_fr || product.name_en))) {
        throw new InvalidInput("Open it and add the name, price and sizes first.");
      }
    }
    const { error } = await supabase.from("products").update({ is_active: bool(active) }).eq("id", productId);
    if (error) return dbFailure(error);
    updateTag(CATALOGUE_TAG);
    return { ok: true };
  });
}

/**
 * Deletes a product and its photos. Past orders keep their own copy of the
 * name, size and price, so they are not affected.
 */
export async function deleteProduct(id: unknown): Promise<ActionResult> {
  return guarded(async () => {
    await requireAdmin();
    const productId = uuid(id, "Product");
    const supabase = await getServerSupabase();

    const { error } = await supabase.from("products").delete().eq("id", productId);
    if (error) return dbFailure(error);

    // Includes uploads that were never saved to the product.
    const folder = `products/${productId}`;
    const { data: files } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).list(folder, { limit: 100 });
    if (files?.length) {
      const { error: removeError } = await supabase.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .remove(files.map((f) => `${folder}/${f.name}`));
      if (removeError) console.error("[admin] photo cleanup failed", removeError.message);
    }

    updateTag(CATALOGUE_TAG);
    return { ok: true };
  });
}
