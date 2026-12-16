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
  const [{ data: products }, { count: sizeGroups }] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name_fr, name_en, price, is_active, badge, categories(name_fr, name_en), product_images(storage_path, position), product_variants(stock)",
      )
      .order("created_at", { ascending: false }),
    supabase.from("size_groups").select("*", { count: "exact", head: true }),
  ]);

  if (!sizeGroups) {
    return (
      <div className="rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
        <p className="font-extrabold">Add your sizes first</p>
        <p className="mt-1 text-[15px] text-ink-muted">
          Every product needs a size group (for example “Kids up to 15”) so you can enter stock per size.
        </p>
        <Link href="/admin/sizes" className={`${buttonStyles.secondary} mt-4 no-underline`}>
          Go to Sizes
        </Link>
      </div>
    );
  }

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
          image: images[0]?.storage_path ?? null,
          photos: images.length,
          stock: p.product_variants.reduce((sum, v) => sum + v.stock, 0),
        };
      })}
    />
  );
}
