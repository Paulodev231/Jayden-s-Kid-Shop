"use server";

import { updateTag } from "next/cache";
import { type ActionResult, dbFailure, guarded } from "@/lib/admin-result";
import { requireAdmin } from "@/lib/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { slugify } from "@/lib/slug";
import { getServerSupabase } from "@/lib/supabase/server";
import { InvalidInput, bool, int, text, uuid, uuidList, uuidOrNull } from "@/lib/validate";

/*
 * Sizes, categories and delivery zones. Every action:
 *   1. checks the caller is an admin (Server Actions are public endpoints),
 *   2. validates every field,
 *   3. writes with the admin's own session, so RLS applies too,
 *   4. refreshes the storefront cache.
 */

type Table = "categories" | "size_groups" | "size_options" | "delivery_zones";

async function db() {
  await requireAdmin();
  return getServerSupabase();
}

function done(): ActionResult {
  updateTag(CATALOGUE_TAG);
  return { ok: true };
}

/** At least one of the two languages must be filled. */
function names(fr: unknown, en: unknown, label: string, max = 80) {
  const name_fr = text(fr, `${label} (French)`, { max });
  const name_en = text(en, `${label} (English)`, { max });
  if (!name_fr && !name_en) throw new InvalidInput(`Enter a ${label.toLowerCase()} in French or English.`);
  return { name_fr, name_en };
}

async function nextPosition(table: Table, sizeGroupId?: string) {
  const supabase = await getServerSupabase();
  const { data } =
    table === "size_options" && sizeGroupId
      ? await supabase
          .from("size_options")
          .select("position")
          .eq("size_group_id", sizeGroupId)
          .order("position", { ascending: false })
          .limit(1)
      : await supabase.from(table).select("position").order("position", { ascending: false }).limit(1);
  return (data?.[0]?.position ?? -1) + 1;
}

export async function reorder(table: Table, ids: unknown): Promise<ActionResult> {
  return guarded(async () => {
    if (!["categories", "size_groups", "size_options", "delivery_zones"].includes(table)) {
      throw new InvalidInput("Invalid list.");
    }
    const supabase = await db();
    const { error } = await supabase.rpc("set_positions", { p_table: table, p_ids: uuidList(ids) });
    return error ? dbFailure(error) : done();
  });
}

// ------------------------------------------------------------------- sizes

export async function saveSizeGroup(input: {
  id?: unknown;
  name_fr: unknown;
  name_en: unknown;
}): Promise<ActionResult> {
  return guarded(async () => {
    const id = uuidOrNull(input.id);
    const values = names(input.name_fr, input.name_en, "Group name");
    const supabase = await db();
    const { error } = id
      ? await supabase.from("size_groups").update(values).eq("id", id)
      : await supabase.from("size_groups").insert({ ...values, position: await nextPosition("size_groups") });
    return error ? dbFailure(error) : done();
  });
}

export async function deleteSizeGroup(id: unknown): Promise<ActionResult> {
  return guarded(async () => {
    const supabase = await db();
    const { error } = await supabase.from("size_groups").delete().eq("id", uuid(id));
    return error
      ? dbFailure(error, "Some products use this size group. Move them to another group first.")
      : done();
  });
}

export async function saveSizeOption(input: {
  id?: unknown;
  size_group_id: unknown;
  label_fr: unknown;
  label_en: unknown;
  height_min_cm: unknown;
  height_max_cm: unknown;
  chest_cm: unknown;
  waist_cm: unknown;
}): Promise<ActionResult> {
  return guarded(async () => {
    const id = uuidOrNull(input.id);
    const size_group_id = uuid(input.size_group_id, "Size group");
    const label_fr = text(input.label_fr, "Size (French)", { max: 30 });
    const label_en = text(input.label_en, "Size (English)", { max: 30 });
    if (!label_fr && !label_en) throw new InvalidInput("Enter the size, e.g. 3-4 ans.");
    const cm = (v: unknown, label: string) => int(v, label, { min: 1, max: 250, required: false });
    const height_min_cm = cm(input.height_min_cm, "Height from");
    const height_max_cm = cm(input.height_max_cm, "Height to");
    if (height_min_cm && height_max_cm && height_min_cm > height_max_cm) {
      throw new InvalidInput("“Height from” must be smaller than “Height to”.");
    }
    const values = {
      label_fr,
      label_en,
      height_min_cm,
      height_max_cm,
      chest_cm: cm(input.chest_cm, "Chest"),
      waist_cm: cm(input.waist_cm, "Waist"),
    };
    const supabase = await db();
    const { error } = id
      ? await supabase.from("size_options").update(values).eq("id", id)
      : await supabase.from("size_options").insert({
          ...values,
          size_group_id,
          position: await nextPosition("size_options", size_group_id),
        });
    return error ? dbFailure(error) : done();
  });
}

/**
 * A size can go once no product has stock in it. Empty (stock 0) entries for
 * that size are removed with it.
 */
export async function deleteSizeOption(id: unknown): Promise<ActionResult> {
  return guarded(async () => {
    const optionId = uuid(id);
    const supabase = await db();
    const { count } = await supabase
      .from("product_variants")
      .select("id", { count: "exact", head: true })
      .eq("size_option_id", optionId)
      .gt("stock", 0);
    if (count) {
      return {
        ok: false,
        error: `${count} ${count === 1 ? "product has" : "products have"} this size in stock. Set their stock for this size to 0 first.`,
      };
    }
    const variants = await supabase.from("product_variants").delete().eq("size_option_id", optionId);
    if (variants.error) return dbFailure(variants.error);
    const { error } = await supabase.from("size_options").delete().eq("id", optionId);
    return error ? dbFailure(error) : done();
  });
}

// --------------------------------------------------------------- categories

export async function saveCategory(input: {
  id?: unknown;
  name_fr: unknown;
  name_en: unknown;
}): Promise<ActionResult> {
  return guarded(async () => {
    const id = uuidOrNull(input.id);
    const values = names(input.name_fr, input.name_en, "Category name", 60);
    const supabase = await db();
    if (id) {
      // The address (slug) stays the same on rename, so shared links keep working.
      const { error } = await supabase.from("categories").update(values).eq("id", id);
      return error ? dbFailure(error) : done();
    }
    const base = slugify(values.name_fr ?? values.name_en ?? "", "categorie");
    const { data: taken } = await supabase.from("categories").select("slug").like("slug", `${base}%`);
    const used = new Set((taken ?? []).map((r) => r.slug));
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    const { error } = await supabase
      .from("categories")
      .insert({ ...values, slug, position: await nextPosition("categories") });
    return error ? dbFailure(error) : done();
  });
}

export async function setCategoryActive(id: unknown, active: unknown): Promise<ActionResult> {
  return guarded(async () => {
    const supabase = await db();
    const { error } = await supabase.from("categories").update({ is_active: bool(active) }).eq("id", uuid(id));
    return error ? dbFailure(error) : done();
  });
}

/** Products in a deleted category stay, with no category. */
export async function deleteCategory(id: unknown): Promise<ActionResult> {
  return guarded(async () => {
    const supabase = await db();
    const { error } = await supabase.from("categories").delete().eq("id", uuid(id));
    return error ? dbFailure(error) : done();
  });
}

// ----------------------------------------------------------- delivery zones

export async function saveZone(input: {
  id?: unknown;
  name_fr: unknown;
  name_en: unknown;
  fee: unknown;
  eta_fr: unknown;
  eta_en: unknown;
}): Promise<ActionResult> {
  return guarded(async () => {
    const id = uuidOrNull(input.id);
    const values = {
      ...names(input.name_fr, input.name_en, "Zone name"),
      fee: int(input.fee, "Delivery fee", { min: 0, max: 1_000_000 })!,
      eta_fr: text(input.eta_fr, "Delivery time (French)", { max: 60 }),
      eta_en: text(input.eta_en, "Delivery time (English)", { max: 60 }),
    };
    const supabase = await db();
    const { error } = id
      ? await supabase.from("delivery_zones").update(values).eq("id", id)
      : await supabase.from("delivery_zones").insert({ ...values, position: await nextPosition("delivery_zones") });
    return error ? dbFailure(error) : done();
  });
}

export async function setZoneActive(id: unknown, active: unknown): Promise<ActionResult> {
  return guarded(async () => {
    const supabase = await db();
    const { error } = await supabase.from("delivery_zones").update({ is_active: bool(active) }).eq("id", uuid(id));
    return error ? dbFailure(error) : done();
  });
}

/** Past orders keep the zone's name and fee (they are copied onto the order). */
export async function deleteZone(id: unknown): Promise<ActionResult> {
  return guarded(async () => {
    const supabase = await db();
    const { error } = await supabase.from("delivery_zones").delete().eq("id", uuid(id));
    return error ? dbFailure(error) : done();
  });
}
