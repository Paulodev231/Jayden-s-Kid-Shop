import "server-only";

import { getServerSupabase } from "@/lib/supabase/server";
import type { EditorOptions, EditorProduct } from "./ProductEditor";

/** Categories for the product form, in the owner's chosen order. */
export async function loadEditorOptions(): Promise<EditorOptions> {
  const supabase = await getServerSupabase();
  const { data: categories } = await supabase.from("categories").select("id, name_fr, name_en").order("position");
  return {
    categories: (categories ?? []).map((c) => ({ id: c.id, name: c.name_en || c.name_fr || "" })),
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
      // `*`: still works before the latest schema.sql (no audience column yet).
      "*, product_variants(size_option_id, stock, size_options(label_fr, label_en, height_min_cm, height_max_cm, position)), product_images(storage_path, position, width, height)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { product_variants, product_images, ...product } = data;
  return {
    ...product,
    sizes: [...product_variants]
      .sort((a, b) => (a.size_options?.position ?? 0) - (b.size_options?.position ?? 0))
      .map((v) => ({
        optionId: v.size_option_id,
        labelFr: v.size_options?.label_fr ?? null,
        labelEn: v.size_options?.label_en ?? null,
        heightMin: v.size_options?.height_min_cm ?? null,
        heightMax: v.size_options?.height_max_cm ?? null,
        stock: v.stock,
      })),
    images: [...product_images]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ storage_path: i.storage_path, width: i.width, height: i.height })),
  };
}
