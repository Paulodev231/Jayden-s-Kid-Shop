import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { SizesManager } from "./SizesManager";

export const metadata: Metadata = { title: "Sizes" };

export default function SizesPage() {
  return (
    <>
      <PageHeader
        title="Sizes"
        subtitle="Sizes appear on the shop in the order shown here. Measurements feed the size guide customers check before paying."
      />
      <Suspense fallback={<ListSkeleton />}>
        <SizesData />
      </Suspense>
    </>
  );
}

async function SizesData() {
  await requireAdmin();
  const supabase = await getServerSupabase();
  const { data: groups } = await supabase
    .from("size_groups")
    .select(
      "id, name_fr, name_en, position, size_options(id, label_fr, label_en, position, height_min_cm, height_max_cm, chest_cm, waist_cm)",
    )
    .order("position")
    .order("position", { referencedTable: "size_options" });

  return <SizesManager groups={groups ?? []} />;
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-4">
      <div className="h-56 rounded-[24px] bg-white ring-1 ring-line" />
      <div className="h-40 rounded-[24px] bg-white ring-1 ring-line" />
    </div>
  );
}
