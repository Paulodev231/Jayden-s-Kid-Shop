import type { Metadata } from "next";
import { PhoneIcon } from "@/components/icons";
import { PageHero } from "@/components/shop/Heading";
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
  // Zones are optional (without them the delivery fee is agreed by phone).
  const open = settings.networks.length > 0;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 sm:px-6">
      <PageHero eyebrow={dict.checkout.eyebrow} title={dict.checkout.title} />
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
        <div className="card flex flex-col gap-4 rounded-[28px] p-6">
          <p className="text-lg font-bold">{dict.checkout.closed}</p>
          {settings.phones.map((p) => (
            <a
              key={p}
              href={telHref(p)}
              className="btn-primary inline-flex min-h-13 w-fit items-center gap-2 rounded-full px-6 font-extrabold no-underline"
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
