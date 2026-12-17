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

type Table = "categories" | "delivery_zones";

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

async function nextPosition(table: Table) {
  const supabase = await getServerSupabase();
  const { data } = await supabase.from(table).select("position").order("position", { ascending: false }).limit(1);
  return (data?.[0]?.position ?? -1) + 1;
}

export async function reorder(table: Table, ids: unknown): Promise<ActionResult> {
  return guarded(async () => {
    if (!["categories", "delivery_zones"].includes(table)) {
      throw new InvalidInput("Invalid list.");
    }
    const supabase = await db();
    const { error } = await supabase.rpc("set_positions", { p_table: table, p_ids: uuidList(ids) });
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
