import type { Metadata } from "next";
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
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pt-6 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{dict.cart.title}</h1>
      <CartView locale={locale} t={dict.cart} common={dict.common} noPhoto={dict.product.noPhoto} />
    </div>
  );
}
