import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { loadEditorOptions } from "../data";
import { BulkAdd } from "./BulkAdd";

export const metadata: Metadata = { title: "Add many" };

export default function BulkAddPage() {
  return (
    <div className="pb-28">
      <PageHeader title="Add many" back={{ href: "/admin/products", label: "Products" }} />
      <Suspense fallback={<div className="h-[24rem] animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <Bulk />
      </Suspense>
    </div>
  );
}

async function Bulk() {
  await requireAdmin();
  const { categories } = await loadEditorOptions();
  return <BulkAdd categories={categories} />;
}
