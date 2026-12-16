import type { Metadata } from "next";
import { ClockIcon, MapPinIcon, PhoneIcon, TruckIcon, WalletIcon, WhatsAppIcon } from "@/components/icons";
import { PageHero } from "@/components/shop/Heading";
import { WhatsAppButton } from "@/components/shop/WhatsAppButton";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { tx } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { getDeliveryZones, getShopSettings } from "@/lib/shop";
import { fill } from "@/i18n/format";
import type { ReactNode } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.contact.title, description: dict.contact.intro };
}

export default async function ContactPage() {
  const locale = await getLocale();
  const [dict, settings, zones] = await Promise.all([getDictionary(locale), getShopSettings(), getDeliveryZones()]);
  const t = dict.contact;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 sm:px-6">
      <PageHero eyebrow={t.eyebrow} title={t.title} intro={t.intro} />

      {settings.whatsapp ? (
        <section className="flex flex-col gap-4 rounded-[28px] bg-gradient-to-br from-wa-50 to-white p-6 shadow-[0_0_0_1px_rgb(11_122_67/0.12)] sm:flex-row sm:items-center">
          <span className="btn-wa grid size-12 shrink-0 place-items-center rounded-full">
            <WhatsAppIcon className="size-6" />
          </span>
          <div className="flex-1">
            <h2 className="font-display text-xl font-semibold">{dict.home.waTitle}</h2>
            <p className="mt-1 text-[15px] text-ink-muted">{dict.home.waText}</p>
          </div>
          <WhatsAppButton number={settings.whatsapp} message={dict.common.waHello} label={t.whatsappTitle} />
        </section>
      ) : null}

      {settings.phones.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {settings.phones.map((p, i) => (
            <li key={p}>
              <a
                href={telHref(p)}
                className="card flex min-h-[84px] items-center gap-4 rounded-[24px] p-4 text-ink no-underline transition-transform active:scale-[0.98]"
              >
                <span className={`grid size-12 place-items-center rounded-full text-white ${i % 2 ? "bg-gradient-to-b from-blue-500 to-blue-600 shadow-blue" : "btn-primary"}`}>
                  <PhoneIcon className="size-[22px]" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-ink-muted">{dict.common.callLabel}</span>
                  <span className="text-[1.35rem] leading-tight font-extrabold tabular-nums">{formatCameroonPhone(p)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid gap-4">
        {settings.address ? (
          <Info icon={<MapPinIcon className="size-6" />} title={t.addressTitle} tone="blue">
            <p className="text-lg font-extrabold text-ink">{settings.address}</p>
            {settings.city ? <p>{settings.city}</p> : null}
          </Info>
        ) : null}
        <Info icon={<ClockIcon className="size-6" />} title={t.hoursTitle} tone="pink">
          <p>{dict.home.alwaysOpen}</p>
        </Info>
        <Info icon={<WalletIcon className="size-6" />} title={t.paymentTitle} tone="blue">
          <p>{t.paymentText}</p>
          {settings.networks.length ? (
            <p className="mt-1 font-bold text-ink">{settings.networks.map((n) => n.name).join(" · ")}</p>
          ) : null}
        </Info>
        <Info icon={<TruckIcon className="size-6" />} title={t.deliveryTitle} tone="pink">
          {zones.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {zones.map((z) => (
                <li key={z.id} className="flex items-baseline justify-between gap-3 py-2">
                  <span>
                    <span className="block font-bold text-ink">{tx(z.name, locale)}</span>
                    {tx(z.eta, locale) ? <span className="text-sm">{tx(z.eta, locale)}</span> : null}
                  </span>
                  <span className="shrink-0 font-extrabold text-ink tabular-nums">
                    {z.fee === 0 ? dict.common.free : formatFCFA(z.fee)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t.deliveryEmpty}</p>
          )}
          {zones.length && settings.freeDeliveryThreshold ? (
            <p className="mt-2 font-bold text-pink-700">
              {fill(dict.checkout.freeFrom, { amount: formatFCFA(settings.freeDeliveryThreshold) })}
            </p>
          ) : null}
        </Info>
        <Info icon={<span className="text-xl font-extrabold">!</span>} title={t.returnsTitle} tone="pink">
          <p className="font-bold text-ink">{t.returnsText}</p>
        </Info>
      </div>
    </div>
  );
}

function Info({ icon, title, tone, children }: { icon: ReactNode; title: string; tone: "pink" | "blue"; children: ReactNode }) {
  return (
    <section className="glass flex gap-4 rounded-[26px] p-5">
      <span
        className={`grid size-12 shrink-0 place-items-center rounded-full ${tone === "pink" ? "bg-pink-50 text-pink-600" : "bg-blue-50 text-blue-600"}`}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 text-[15px] leading-relaxed text-ink-muted">
        <h2 className="mb-1 font-display text-xl font-semibold text-ink">{title}</h2>
        {children}
      </div>
    </section>
  );
}
