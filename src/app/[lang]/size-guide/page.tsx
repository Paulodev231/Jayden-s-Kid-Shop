import type { Metadata } from "next";
import { PageHero } from "@/components/shop/Heading";
import { HowToMeasure, SizeTable } from "@/components/shop/SizeTable";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { tx } from "@/lib/catalogue";
import { type SizeGroup, type SizeGuideRow, getCatalogue } from "@/lib/shop";
import { ageSortKey } from "@/lib/sizes";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.sizeGuide.title, description: dict.sizeGuide.intro };
}

export default async function SizeGuidePage() {
  const locale = await getLocale();
  const [dict, catalogue] = await Promise.all([getDictionary(locale), getCatalogue()]);
  const t = dict.sizeGuide;
  // One table of every size on sale, youngest first. Each product has its
  // own sizes; the same size on several products is merged into one row,
  // with the widest height range given.
  const used = new Set(catalogue.products.map((p) => p.sizeGroupId));
  const rows = new Map<string, SizeGuideRow>();
  for (const g of catalogue.sizeGroups) {
    if (!used.has(g.id)) continue;
    for (const o of g.options) {
      const key = tx(o.label, locale);
      const row = rows.get(key);
      if (!row) {
        rows.set(key, { ...o });
        continue;
      }
      const min = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.min(a, b));
      const max = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.max(a, b));
      row.heightMin = min(row.heightMin, o.heightMin);
      row.heightMax = max(row.heightMax, o.heightMax);
      row.chest ??= o.chest;
      row.waist ??= o.waist;
    }
  }
  const guide: SizeGroup = {
    id: "guide",
    name: { fr: null, en: null },
    options: [...rows.values()].sort((a, b) => ageSortKey(a.label) - ageSortKey(b.label)),
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 sm:px-6">
      <PageHero eyebrow={t.eyebrow} title={t.title} intro={t.intro} />

      {guide.options.length ? (
        <SizeTable group={guide} locale={locale} t={t} />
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
