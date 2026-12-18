"use server";

import { updateTag } from "next/cache";
import { type ActionFailure, type ActionResult, dbFailure, guarded } from "@/lib/admin-result";
import { requireAdmin } from "@/lib/auth";
import { CATALOGUE_TAG, MAX_BULK_PRODUCTS, MAX_COLORS, PRODUCT_IMAGES_BUCKET } from "@/lib/catalogue";
import { slugify } from "@/lib/slug";
import { AGE_LIMITS, type AgeUnit, type EditorSize, HEIGHT_LIMITS, MAX_SIZES, ageLabel, ageSortKey, privateGroupName } from "@/lib/sizes";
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
      sizes: EditorSize[];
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
 *
 * Sizes belong to the product: each is an age range (and optionally a height
 * range in cm) with its stock. They are kept in the product's own size group
 * (see src/lib/sizes.ts), so no shared list has to be set up first.
 */
export async function saveProduct(input: Record<string, unknown>): Promise<SaveProductResult> {
  return guarded(async () => {
    await requireAdmin();

    const id = uuid(input.id, "Product");
    const name_fr = text(input.name_fr, "Name (French)", { max: 120 });
    const name_en = text(input.name_en, "Name (English)", { max: 120 });

    const price = int(input.price, "Price", { min: 1, max: 10_000_000, required: false });
    const category_id = uuidOrNull(input.category_id, "Category");

    const badge = typeof input.badge === "string" ? input.badge : "";
    if (!(BADGES as readonly string[]).includes(badge)) throw new InvalidInput("Badge: invalid value.");
    const audience = typeof input.audience === "string" ? input.audience : "";
    if (!(AUDIENCES as readonly string[]).includes(audience)) throw new InvalidInput("Girls or boys: invalid value.");

    const sizes = readSizes(input.sizes);
    const colors = readColors(input.colors);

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

    const is_active = bool(input.is_active);
    if (is_active) {
      const missing = [
        images.length ? null : "a photo",
        name_fr || name_en ? null : "a name",
        price ? null : "a price",
        sizes.length ? null : "sizes",
      ].filter(Boolean);
      if (missing.length) {
        throw new InvalidInput(`To show it in the shop, add ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")}.`);
      }
    }

    const supabase = await getServerSupabase();

    // The product's own sizes: update the ones she edited, add new ones.
    const { data: group, error: groupError } = await supabase
      .from("size_groups")
      .select("id, size_options(id)")
      .eq("name_en", privateGroupName(id))
      .maybeSingle();
    if (groupError) return dbFailure(groupError);
    let size_group_id = group?.id ?? null;
    if (!size_group_id && sizes.length) {
      const { data: created, error: createError } = await supabase
        .from("size_groups")
        .insert({ name_en: privateGroupName(id), position: 1000 })
        .select("id")
        .single();
      if (createError) return dbFailure(createError);
      size_group_id = created.id;
    }
    const own = new Set((group?.size_options ?? []).map((o) => o.id));
    const stock: { size_option_id: string; stock: number; original: number }[] = [];
    for (const [position, size] of sizes.entries()) {
      const values = {
        label_fr: size.label.fr,
        label_en: size.label.en,
        height_min_cm: size.heightMin,
        height_max_cm: size.heightMax,
        position,
      };
      if (size.optionId && own.has(size.optionId)) {
        const { error: updateError } = await supabase.from("size_options").update(values).eq("id", size.optionId);
        if (updateError) return dbFailure(updateError);
        stock.push({ size_option_id: size.optionId, stock: size.stock, original: size.original });
      } else {
        // New, or one from the old shared size lists: it becomes the product's own.
        const { data: option, error: insertError } = await supabase
          .from("size_options")
          .insert({ ...values, size_group_id: size_group_id! })
          .select("id")
          .single();
        if (insertError) return dbFailure(insertError);
        own.add(option.id);
        stock.push({ size_option_id: option.id, stock: size.stock, original: 0 });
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
        size_group_id: sizes.length ? size_group_id : null,
        price,
        badge,
        audience,
        is_active,
        stock,
        images,
      },
    });
    if (error) return dbFailure(error);

    // Colours: a plain list on the product (stock stays per size).
    const { error: colorsError } = await supabase.from("products").update({ colors }).eq("id", id);
    if (colorsError) {
      // A database without the latest schema.sql has no colours column.
      const oldDatabase = /colors/.test(colorsError.message);
      if (!(oldDatabase && colors.length === 0)) {
        return {
          ok: false,
          error: oldDatabase
            ? "Saved, except the colours: run supabase/schema.sql again in Supabase (README step 3), then save again."
            : "Saved, except the colours. Try saving again.",
        };
      }
    }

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

    // Sizes she removed: the stock rows are gone, now the sizes themselves.
    const kept = stock.map((v) => v.size_option_id);
    if (size_group_id) {
      const query = supabase.from("size_options").delete().eq("size_group_id", size_group_id);
      const { error: tidyError } = kept.length ? await query.not("id", "in", `(${kept.join(",")})`) : await query;
      if (tidyError) console.error("[admin] size cleanup failed", tidyError.message);
      if (!kept.length) await supabase.from("size_groups").delete().eq("id", size_group_id);
    }

    const { data: variants } = await supabase
      .from("product_variants")
      .select("size_option_id, stock")
      .eq("product_id", id);
    const stockNow = new Map((variants ?? []).map((v) => [v.size_option_id, v.stock]));

    updateTag(CATALOGUE_TAG);
    return {
      ok: true,
      id,
      sizes: sizes.map((size, i) => ({
        optionId: kept[i],
        labelFr: size.label.fr,
        labelEn: size.label.en,
        heightMin: size.heightMin,
        heightMax: size.heightMax,
        stock: stockNow.get(kept[i]) ?? size.stock,
      })),
      imagePaths: images.map((i) => i.storage_path),
      cleanupFailed,
    };
  });
}

/** Colour names as she typed them ("Rose", "Bleu ciel"): trimmed, no repeats. */
function readColors(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new InvalidInput("Colours: invalid list.");
  if (value.length > MAX_COLORS) throw new InvalidInput(`At most ${MAX_COLORS} colours per product.`);
  const colors = value.map((c, i) => text(c, `Colour ${i + 1}`, { max: 30, required: true })!.replace(/\s+/g, " "));
  const seen = new Set(colors.map((c) => c.toLocaleLowerCase("fr")));
  if (seen.size !== colors.length) throw new InvalidInput("The same colour is entered twice.");
  return colors;
}

/**
 * The sizes typed in the editor, checked and put in age order. Each needs an
 * age (from, and optionally to) or a name it already had; height is optional.
 */
function readSizes(value: unknown) {
  if (!Array.isArray(value)) throw new InvalidInput("Sizes: invalid list.");
  if (value.length > MAX_SIZES) throw new InvalidInput(`At most ${MAX_SIZES} sizes per product.`);
  const sizes = value.map((row: unknown, i) => {
    const r = (row ?? {}) as Record<string, unknown>;
    const n = i + 1;
    const unit: AgeUnit = r.unit === "months" ? "months" : "years";
    if (r.unit !== "years" && r.unit !== "months") throw new InvalidInput(`Size ${n}: choose years or months.`);
    const limit = AGE_LIMITS[unit];
    const from = int(r.ageFrom, `Size ${n}, age from`, { min: 0, max: limit, required: false });
    const to = int(r.ageTo, `Size ${n}, age to`, { min: 0, max: limit, required: false });
    const oldLabel = text(r.oldLabel, `Size ${n}`, { max: 40 });
    let label: { fr: string; en: string };
    if (from !== null) {
      if (to !== null && to < from) throw new InvalidInput(`Size ${n}: the second age must be bigger than the first.`);
      label = ageLabel(from, to, unit);
    } else if (to === null && oldLabel) {
      label = { fr: oldLabel, en: oldLabel };
    } else {
      throw new InvalidInput(`Size ${n}: enter the age.`);
    }
    const heightMin = int(r.heightMin, `Size ${n}, height`, { ...HEIGHT_LIMITS, required: false });
    const heightMax = int(r.heightMax, `Size ${n}, height`, { ...HEIGHT_LIMITS, required: false });
    if (heightMin !== null && heightMax !== null && heightMax < heightMin) {
      throw new InvalidInput(`Size ${n}: the second height must be bigger than the first.`);
    }
    return {
      optionId: uuidOrNull(r.optionId, "Size"),
      label,
      heightMin,
      heightMax,
      stock: int(r.stock, `Size ${n}, stock`, { min: 0, max: 9999 })!,
      original: int(r.original, `Size ${n}, stock`, { min: 0, max: 9999 })!,
    };
  });
  const labels = new Set(sizes.map((s) => s.label.fr));
  if (labels.size !== sizes.length) throw new InvalidInput("The same size is entered twice.");
  const optionIds = sizes.flatMap((s) => (s.optionId ? [s.optionId] : []));
  if (new Set(optionIds).size !== optionIds.length) throw new InvalidInput("The same size is entered twice.");
  return sizes
    .map((s, i) => ({ s, i, key: ageSortKey(s.label) }))
    .sort((a, b) => a.key - b.key || a.i - b.i)
    .map(({ s }) => s);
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
    // Its own sizes (stock rows went with the product).
    const { error: sizesError } = await supabase.from("size_groups").delete().eq("name_en", privateGroupName(productId));
    if (sizesError) console.error("[admin] size cleanup failed", sizesError.message);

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
