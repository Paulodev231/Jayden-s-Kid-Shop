import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { ZonesManager } from "./ZonesManager";

export const metadata: Metadata = { title: "Delivery zones" };

export default function DeliveryPage() {
  return (
    <>
      <PageHeader
        title="Delivery zones"
        back={{ href: "/admin/more", label: "More" }}
        subtitle="Optional. With no zones, customers just give their address and you agree the delivery fee and time by phone or WhatsApp. If you add zones, customers must pick one at checkout and its fee is added to the total."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <ZonesData />
      </Suspense>
    </>
  );
}

async function ZonesData() {
  await requireAdmin();
  const supabase = await getServerSupabase();
  const { data } = await supabase
    .from("delivery_zones")
    .select("id, name_fr, name_en, fee, eta_fr, eta_en, is_active")
    .order("position");
  return <ZonesManager zones={data ?? []} />;
}
