import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { loadEditorOptions } from "../data";
import { ProductEditor } from "../ProductEditor";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <div className="pb-28">
      <PageHeader title="New product" back={{ href: "/admin/products", label: "Products" }} />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <NewProduct />
      </Suspense>
    </div>
  );
}

async function NewProduct() {
  await requireAdmin();
  const options = await loadEditorOptions();
  // The id is chosen now so photos can upload into the product's folder
  // before the first save.
  return <ProductEditor id={crypto.randomUUID()} product={null} options={options} />;
}
