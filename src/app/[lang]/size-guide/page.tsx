import type { Metadata } from "next";
import { PageHero } from "@/components/shop/Heading";
import { HowToMeasure, SizeTable } from "@/components/shop/SizeTable";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { tx } from "@/lib/catalogue";
import { getCatalogue } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.sizeGuide.title, description: dict.sizeGuide.intro };
}

export default async function SizeGuidePage() {
  const locale = await getLocale();
  const [dict, catalogue] = await Promise.all([getDictionary(locale), getCatalogue()]);
  const t = dict.sizeGuide;
  // Only groups that products actually use, unless none are in use yet.
  const used = new Set(catalogue.products.map((p) => p.sizeGroupId));
  const groups = catalogue.sizeGroups.filter((g) => g.options.length && (used.size === 0 || used.has(g.id)));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 sm:px-6">
      <PageHero eyebrow={t.eyebrow} title={t.title} intro={t.intro} />

      {groups.length ? (
        groups.map((g) => (
          <section key={g.id} className="flex flex-col gap-3">
            {groups.length > 1 ? <h2 className="font-display text-2xl font-semibold">{tx(g.name, locale)}</h2> : null}
            <SizeTable group={g} locale={locale} t={t} />
          </section>
        ))
      ) : (
        <p className="card rounded-[28px] px-6 py-10 text-center text-lg font-bold text-blue-700">{t.empty}</p>
      )}

      <div className="glass rounded-[28px] p-5 sm:p-7">
        <HowToMeasure t={t} />
      </div>
      <p className="rounded-2xl bg-pink-50 px-5 py-4 text-[15px] font-bold text-pink-700">{dict.common.returnsNote}</p>
    </div>
  );
}
