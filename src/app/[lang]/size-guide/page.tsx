import type { Metadata } from "next";
import { RulerIcon } from "@/components/icons";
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
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-6 sm:px-6">
      <div className="flex flex-col gap-3">
        <span className="grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
          <RulerIcon className="size-7" />
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="text-lg leading-relaxed text-ink-muted">{t.intro}</p>
      </div>

      {groups.length ? (
        groups.map((g) => (
          <section key={g.id} className="flex flex-col gap-3">
            {groups.length > 1 ? <h2 className="text-xl font-extrabold">{tx(g.name, locale)}</h2> : null}
            <SizeTable group={g} locale={locale} t={t} />
          </section>
        ))
      ) : (
        <p className="rounded-[24px] bg-blue-50 px-6 py-10 text-center text-lg font-bold text-blue-700">{t.empty}</p>
      )}

      <div className="rounded-[24px] bg-surface p-5 sm:p-6">
        <HowToMeasure t={t} />
      </div>
      <p className="rounded-2xl bg-pink-50 px-5 py-4 text-[15px] font-bold text-pink-700">{dict.common.returnsNote}</p>
    </div>
  );
}
