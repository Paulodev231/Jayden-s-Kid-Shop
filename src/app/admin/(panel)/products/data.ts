import "server-only";

import { getServerSupabase } from "@/lib/supabase/server";
import type { EditorOptions, EditorProduct } from "./ProductEditor";

/** Categories and sizes for the product form, in the owner's chosen order. */
export async function loadEditorOptions(): Promise<EditorOptions> {
  const supabase = await getServerSupabase();
  const [{ data: categories }, { data: groups }] = await Promise.all([
    supabase.from("categories").select("id, name_fr, name_en").order("position"),
    supabase
      .from("size_groups")
      .select("id, name_fr, name_en, size_options(id, label_fr, label_en, position)")
      .order("position")
      .order("position", { referencedTable: "size_options" }),
  ]);
  return {
    categories: (categories ?? []).map((c) => ({ id: c.id, name: c.name_en || c.name_fr || "" })),
    sizeGroups: (groups ?? []).map((g) => ({
      id: g.id,
      name: g.name_en || g.name_fr || "",
      options: [...g.size_options]
        .sort((a, b) => a.position - b.position)
        .map((o) => ({ id: o.id, label: o.label_en || o.label_fr || "" })),
    })),
  };
}

/**
 * Products that can't be shown yet (no photo, name, price or sizes), in the
 * same order as the Products list, for "Save and next".
 */
export async function loadUnfinishedIds(): Promise<string[]> {
  const supabase = await getServerSupabase();
  const { data } = await supabase
    .from("products")
    .select("id, name_fr, name_en, price, size_group_id, product_images(storage_path)")
    .order("created_at", { ascending: false });
  return (data ?? [])
    .filter((p) => !p.product_images.length || !(p.name_fr || p.name_en) || !p.price || !p.size_group_id)
    .map((p) => p.id);
}

export async function loadProduct(id: string): Promise<EditorProduct | null> {
  const supabase = await getServerSupabase();
  const { data } = await supabase
    .from("products")
    .select(
      "id, slug, name_fr, name_en, description_fr, description_en, fabric_fr, fabric_en, care_fr, care_en, category_id, size_group_id, price, badge, audience, is_active, product_variants(size_option_id, stock), product_images(storage_path, position, width, height)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { product_variants, product_images, ...product } = data;
  return {
    ...product,
    stock: Object.fromEntries(product_variants.map((v) => [v.size_option_id, v.stock])),
    images: [...product_images]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ storage_path: i.storage_path, width: i.width, height: i.height })),
  };
}
