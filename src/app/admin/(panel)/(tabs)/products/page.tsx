import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { buttonStyles } from "@/components/admin/button-styles";
import { PlusIcon } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { ProductList } from "./ProductList";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products"
        action={
          <Link href="/admin/products/new" className={`${buttonStyles.primary} no-underline`}>
            <PlusIcon />
            Add
          </Link>
        }
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <ProductsData />
      </Suspense>
    </>
  );
}

async function ProductsData() {
  await requireAdmin();
  const supabase = await getServerSupabase();
  const { data: products } = await supabase
    .from("products")
    .select(
      // `*`: still works before the latest schema.sql (no audience column yet).
      "*, categories(name_fr, name_en), product_images(storage_path, position), product_variants(stock)",
    )
    .order("created_at", { ascending: false });

  return (
    <ProductList
      products={(products ?? []).map((p) => {
        const images = [...p.product_images].sort((a, b) => a.position - b.position);
        return {
          id: p.id,
          name: p.name_fr || p.name_en || "",
          price: p.price,
          isActive: p.is_active,
          category: p.categories ? p.categories.name_fr || p.categories.name_en : null,
          audience: p.audience === "girls" ? "Girls" : p.audience === "boys" ? "Boys" : p.audience === "both" ? "Girls and boys" : null,
          missing: [
            images.length ? null : "photo",
            p.name_fr || p.name_en ? null : "name",
            p.price ? null : "price",
            p.size_group_id ? null : "sizes",
          ].filter((m): m is string => m !== null),
          image: images[0]?.storage_path ?? null,
          photos: images.length,
          stock: p.product_variants.reduce((sum, v) => sum + v.stock, 0),
        };
      })}
    />
  );
}
