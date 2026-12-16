import type { Metadata } from "next";
import { PageHero } from "@/components/shop/Heading";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { CartView } from "./CartView";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.cart.title, robots: { index: false } };
}

export default async function CartPage() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 sm:px-6">
      <PageHero eyebrow={dict.cart.eyebrow} title={dict.cart.title} />
      <CartView locale={locale} t={dict.cart} common={dict.common} noPhoto={dict.product.noPhoto} />
    </div>
  );
}
