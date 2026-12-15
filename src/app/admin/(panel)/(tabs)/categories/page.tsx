import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { CategoriesManager } from "./CategoriesManager";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categories"
        back={{ href: "/admin/more", label: "More" }}
        subtitle="Shown as tiles on the home page and as filters in the shop, in this order."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <CategoriesData />
      </Suspense>
    </>
  );
}

async function CategoriesData() {
  await requireAdmin();
  const supabase = await getServerSupabase();
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from("categories").select("id, slug, name_fr, name_en, is_active").order("position"),
    supabase.from("products").select("category_id"),
  ]);
  const counts: Record<string, number> = {};
  for (const p of products ?? []) if (p.category_id) counts[p.category_id] = (counts[p.category_id] ?? 0) + 1;

  return <CategoriesManager categories={(categories ?? []).map((c) => ({ ...c, products: counts[c.id] ?? 0 }))} />;
}
