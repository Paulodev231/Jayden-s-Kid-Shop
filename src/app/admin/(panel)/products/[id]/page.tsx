import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { loadEditorOptions, loadProduct, loadUnfinishedIds } from "../data";
import { ProductEditor } from "../ProductEditor";

export const metadata: Metadata = { title: "Edit product" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <div className="pb-28">
      <PageHeader title="Edit product" back={{ href: "/admin/products", label: "Products" }} />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <EditProduct params={params} />
      </Suspense>
    </div>
  );
}

async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [product, options, unfinished] = await Promise.all([loadProduct(id), loadEditorOptions(), loadUnfinishedIds()]);
  if (!product) notFound();
  return <ProductEditor key={id} id={id} product={product} options={options} unfinished={unfinished} />;
}
