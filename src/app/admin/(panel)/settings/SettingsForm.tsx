"use client";

import { useState, type ReactNode } from "react";
import { saveSettings } from "@/app/admin/settings-actions";
import { Field } from "@/components/admin/Field";
import { MoneyField } from "@/components/admin/MoneyField";
import { SaveBar } from "@/components/admin/SaveBar";
import { NETWORK_ERROR, Select } from "@/components/admin/ui";
import { formatCameroonPhone } from "@/lib/phone";
import { useSafeAction } from "@/lib/use-safe-action";

type Settings = {
  mtn_momo_number: string | null;
  mtn_payee_name: string | null;
  orange_money_number: string | null;
  orange_payee_name: string | null;
  address: string | null;
  city: string | null;
  contact_phones: string[];
  whatsapp_number: string | null;
  shop_email: string | null;
  free_delivery_threshold: number | null;
  order_expiry_minutes: number;
};

const EXPIRY = [
  { minutes: 120, label: "2 hours" },
  { minutes: 360, label: "6 hours" },
  { minutes: 720, label: "12 hours" },
  { minutes: 1440, label: "24 hours" },
  { minutes: 2880, label: "2 days" },
  { minutes: 4320, label: "3 days" },
];

/** "671250447" -> "671 25 04 47" with plain spaces, easier to check by eye. */
const readable = (n: string | null) => (n ? formatCameroonPhone(n).replace(/\s/g, " ") : "");

function toForm(s: Settings) {
  const phones = [...s.contact_phones.map(readable), "", "", ""].slice(0, 3);
  return {
    mtn_momo_number: readable(s.mtn_momo_number),
    mtn_payee_name: s.mtn_payee_name ?? "",
    orange_money_number: readable(s.orange_money_number),
    orange_payee_name: s.orange_payee_name ?? "",
    address: s.address ?? "",
    city: s.city ?? "",
    phone1: phones[0],
    phone2: phones[1],
    phone3: phones[2],
    whatsapp_number: readable(s.whatsapp_number),
    shop_email: s.shop_email ?? "",
    free_delivery_threshold: s.free_delivery_threshold ? String(s.free_delivery_threshold) : "",
    order_expiry_minutes: String(s.order_expiry_minutes),
  };
}

export function SettingsForm({ initial }: { initial: Settings }) {
  const [saved, setSaved] = useState(() => toForm(initial));
  const [v, setV] = useState(saved);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const save = useSafeAction(saveSettings);
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);

  const field = (key: keyof typeof v) => ({
    value: v[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setStatus(null);
      setV((old) => ({ ...old, [key]: e.target.value }));
    },
  });
  const phone = { inputMode: "tel" as const, placeholder: "6XX XX XX XX", autoComplete: "off" };

  async function onSave() {
    setStatus(null);
    const result = await save.run({
      ...v,
      contact_phones: [v.phone1, v.phone2, v.phone3],
    });
    if (!result) return setStatus({ tone: "error", text: NETWORK_ERROR });
    if (!result.ok) return setStatus({ tone: "error", text: result.error });
    // Show what was stored, tidied ("671250447" -> "671 25 04 47").
    const tidy = (x: string) => (x.trim() ? readable(x.replace(/\D/g, "").slice(-9)) : "");
    const next = {
      ...v,
      mtn_momo_number: tidy(v.mtn_momo_number),
      orange_money_number: tidy(v.orange_money_number),
      phone1: tidy(v.phone1),
      phone2: tidy(v.phone2),
      phone3: tidy(v.phone3),
      whatsapp_number: tidy(v.whatsapp_number),
    };
    setV(next);
    setSaved(next);
    setStatus({ tone: "ok", text: "Saved. The shop is updated." });
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave();
      }}
    >
      <Section
        title="Mobile Money"
        text="Customers see these after ordering and send the money themselves. A network only shows on the shop when its number is filled in."
      >
        <Field id="mtn" label="MTN MoMo number" {...phone} {...field("mtn_momo_number")} />
        <Field
          id="mtn-name"
          label="Name on the MTN account"
          hint="Exactly as customers see it when they send money, so they know it's you."
          {...field("mtn_payee_name")}
        />
        <Field id="orange" label="Orange Money number" hint="Leave empty until you have one." {...phone} {...field("orange_money_number")} />
        <Field id="orange-name" label="Name on the Orange account" {...field("orange_payee_name")} />
      </Section>

      <Section title="Contact" text="Shown on the shop's contact page and footer.">
        <Field id="address" label="Address" {...field("address")} />
        <Field id="city" label="City" {...field("city")} />
        <Field id="phone1" label="Phone 1" {...phone} {...field("phone1")} />
        <Field id="phone2" label="Phone 2" {...phone} {...field("phone2")} />
        <Field id="phone3" label="Phone 3 (optional)" {...phone} {...field("phone3")} />
        <Field
          id="whatsapp"
          label="WhatsApp number"
          hint="Customers tap the WhatsApp button to message this number. Leave empty to hide the button."
          {...phone}
          {...field("whatsapp_number")}
        />
        <Field id="email" label="Shop email (optional)" type="email" inputMode="email" autoCapitalize="none" {...field("shop_email")} />
      </Section>

      <Section title="Orders">
        <MoneyField
          id="free-delivery"
          label="Free delivery from (optional)"
          hint="Only used with delivery zones that have a fee. Orders at or above this amount get free delivery. Leave empty for never."
          placeholder="No free delivery"
          value={v.free_delivery_threshold}
          onChange={(digits) => {
            setStatus(null);
            setV((old) => ({ ...old, free_delivery_threshold: digits }));
          }}
        />
        <Select
          id="expiry"
          label="Cancel unpaid orders after"
          hint="Orders still waiting for payment are cancelled and their items go back in stock. Orders where the customer says they paid are never cancelled automatically."
          value={v.order_expiry_minutes}
          onChange={(e) => {
            setStatus(null);
            setV((old) => ({ ...old, order_expiry_minutes: e.target.value }));
          }}
        >
          {EXPIRY.map((o) => (
            <option key={o.minutes} value={o.minutes}>
              {o.label}
            </option>
          ))}
        </Select>
      </Section>

      <SaveBar dirty={dirty} pending={save.pending} status={status} disabled={!dirty} onSave={onSave} />
    </form>
  );
}

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        {text ? <p className="mt-0.5 text-sm text-ink-muted">{text}</p> : null}
      </div>
      {children}
    </fieldset>
  );
}
