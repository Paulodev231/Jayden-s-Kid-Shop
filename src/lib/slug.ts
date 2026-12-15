/**
 * "Robe à fleurs (rose)" -> "robe-a-fleurs-rose". Used for product and
 * category addresses (/fr/produit/robe-a-fleurs-rose). Uniqueness is handled
 * by the database.
 */
export function slugify(input: string, fallback = "item"): string {
  const slug = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || fallback;
}
