import type { Metadata, Viewport } from "next";
import { locales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { BottomNav } from "@/components/shop/BottomNav";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { WhatsAppFloat } from "@/components/shop/WhatsAppButton";
import { siteUrl } from "@/lib/env";
import { getShopSettings } from "@/lib/shop";
import { fraunces, nunito } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: dict.meta.title, template: `%s · ${dict.meta.title}` },
    description: dict.meta.description,
    alternates: {
      languages: { fr: "/fr", en: "/en" },
    },
    // What WhatsApp / Facebook show when the link is shared.
    openGraph: {
      siteName: dict.meta.title,
      locale: locale === "fr" ? "fr_CM" : "en_CM",
      images: [{ url: "/brand/og.jpg", width: 1200, height: 630 }],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#fdfafc",
  width: "device-width",
  initialScale: 1,
  // Lets the bottom bar sit above the iPhone home indicator.
  viewportFit: "cover",
};

export default async function StorefrontRootLayout({
  children,
}: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const [dict, settings] = await Promise.all([getDictionary(locale), getShopSettings()]);
  return (
    <html lang={locale} className={`${nunito.variable} ${fraunces.variable}`}>
      <body className="aurora flex min-h-dvh flex-col text-ink antialiased">
        <SiteHeader locale={locale} dict={dict} />
        <main className="flex-1">{children}</main>
        <SiteFooter locale={locale} dict={dict} />
        <BottomNav
          locale={locale}
          whatsapp={settings.whatsapp}
          waMessage={dict.common.waHello}
          labels={{
            home: dict.nav.home,
            shop: dict.nav.shop,
            sizes: dict.nav.sizeGuideShort,
            contact: dict.nav.contact,
            whatsapp: dict.nav.whatsapp,
            nav: dict.header.mainNav,
          }}
        />
        <WhatsAppFloat number={settings.whatsapp} message={dict.common.waHello} label={dict.common.whatsappLabel} />
      </body>
    </html>
  );
}
