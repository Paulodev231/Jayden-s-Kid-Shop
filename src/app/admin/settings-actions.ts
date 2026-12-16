"use server";

import { updateTag } from "next/cache";
import { type ActionResult, dbFailure, guarded } from "@/lib/admin-result";
import { requireAdmin } from "@/lib/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { normalizeCameroonPhone } from "@/lib/phone";
import { getServerSupabase } from "@/lib/supabase/server";
import { InvalidInput, int, text } from "@/lib/validate";

const EXPIRY_CHOICES = [120, 360, 720, 1440, 2880, 4320];

function phoneOrNull(value: unknown, label: string): string | null {
  const raw = text(value, label, { max: 30 });
  if (!raw) return null;
  const phone = normalizeCameroonPhone(raw);
  if (!phone) throw new InvalidInput(`${label}: enter a 9-digit number starting with 6.`);
  return phone;
}

export async function saveSettings(input: {
  mtn_momo_number: unknown;
  mtn_payee_name: unknown;
  orange_money_number: unknown;
  orange_payee_name: unknown;
  address: unknown;
  city: unknown;
  contact_phones: unknown;
  whatsapp_number: unknown;
  shop_email: unknown;
  free_delivery_threshold: unknown;
  order_expiry_minutes: unknown;
}): Promise<ActionResult> {
  return guarded(async () => {
    await requireAdmin();

    const mtn_momo_number = phoneOrNull(input.mtn_momo_number, "MTN MoMo number");
    const mtn_payee_name = text(input.mtn_payee_name, "MTN account name", { max: 80 });
    const orange_money_number = phoneOrNull(input.orange_money_number, "Orange Money number");
    const orange_payee_name = text(input.orange_payee_name, "Orange account name", { max: 80 });
    if (mtn_momo_number && !mtn_payee_name) {
      throw new InvalidInput("Add the name the MTN money arrives under, so customers know it's the right account.");
    }
    if (orange_money_number && !orange_payee_name) {
      throw new InvalidInput("Add the name the Orange money arrives under, so customers know it's the right account.");
    }

    if (!Array.isArray(input.contact_phones) || input.contact_phones.length > 3) {
      throw new InvalidInput("Contact phones: invalid list.");
    }
    const contact_phones = input.contact_phones
      .map((p, i) => phoneOrNull(p, `Contact phone ${i + 1}`))
      .filter((p): p is string => Boolean(p));

    const shop_email = text(input.shop_email, "Shop email", { max: 254 });
    if (shop_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(shop_email)) {
      throw new InvalidInput("Shop email doesn't look like an email address.");
    }

    const order_expiry_minutes = int(input.order_expiry_minutes, "Unpaid orders", { min: 15, max: 10080 })!;
    if (!EXPIRY_CHOICES.includes(order_expiry_minutes)) throw new InvalidInput("Unpaid orders: pick one of the options.");

    const values = {
      mtn_momo_number,
      mtn_payee_name: mtn_momo_number ? mtn_payee_name : null,
      orange_money_number,
      orange_payee_name: orange_money_number ? orange_payee_name : null,
      address: text(input.address, "Address", { max: 200 }),
      city: text(input.city, "City", { max: 80 }),
      contact_phones,
      whatsapp_number: phoneOrNull(input.whatsapp_number, "WhatsApp number"),
      shop_email,
      free_delivery_threshold: int(input.free_delivery_threshold, "Free delivery from", {
        min: 1,
        max: 10_000_000,
        required: false,
      }),
      order_expiry_minutes,
    };

    const supabase = await getServerSupabase();
    const { error } = await supabase.from("store_settings").update(values).eq("id", true);
    if (error) return dbFailure(error);
    updateTag(CATALOGUE_TAG);
    return { ok: true };
  });
}
