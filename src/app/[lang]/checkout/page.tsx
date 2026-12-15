import type { Metadata } from "next";
import { PhoneIcon } from "@/components/icons";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { tx } from "@/lib/catalogue";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { getDeliveryZones, getShopSettings } from "@/lib/shop";
import { CheckoutForm } from "./CheckoutForm";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage() {
  const locale = await getLocale();
  const [dict, settings, zones] = await Promise.all([getDictionary(locale), getShopSettings(), getDeliveryZones()]);
  const open = settings.networks.length > 0 && zones.length > 0;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pt-6 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{dict.checkout.title}</h1>
      {open ? (
        <CheckoutForm
          locale={locale}
          zones={zones.map((z) => ({ id: z.id, name: tx(z.name, locale), eta: tx(z.eta, locale), fee: z.fee }))}
          freeFrom={settings.freeDeliveryThreshold}
          t={dict.checkout}
          common={dict.common}
          sizeGuideLabel={dict.nav.sizeGuide}
          sizeLabel={dict.cart.sizeLabel}
          continueLabel={dict.cart.continue}
        />
      ) : (
        <div className="flex flex-col gap-4 rounded-[28px] bg-pink-50 p-6">
          <p className="text-lg font-bold">{dict.checkout.closed}</p>
          {settings.phones.map((p) => (
            <a
              key={p}
              href={telHref(p)}
              className="inline-flex min-h-13 w-fit items-center gap-2 rounded-full bg-pink-500 px-6 font-extrabold text-white no-underline shadow-pink"
            >
              <PhoneIcon className="size-5" />
              {formatCameroonPhone(p)}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
