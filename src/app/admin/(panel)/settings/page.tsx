import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="pb-28">
      <PageHeader title="Settings" back={{ href: "/admin/more", label: "More" }} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[24px] bg-white ring-1 ring-line" />}>
        <SettingsData />
      </Suspense>
    </div>
  );
}

async function SettingsData() {
  await requireAdmin();
  const supabase = await getServerSupabase();
  const { data } = await supabase
    .from("store_settings")
    .select(
      "mtn_momo_number, mtn_payee_name, orange_money_number, orange_payee_name, address, city, contact_phones, whatsapp_number, shop_email, free_delivery_threshold, order_expiry_minutes",
    )
    .eq("id", true)
    .single();

  if (!data) {
    return (
      <p className="rounded-2xl bg-pink-50 p-4 font-semibold text-pink-700">
        The settings row is missing. Run supabase/schema.sql again (README, step 3).
      </p>
    );
  }
  return <SettingsForm initial={data} />;
}
