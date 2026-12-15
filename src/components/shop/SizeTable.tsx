import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { tx } from "@/lib/catalogue";
import type { SizeGroup } from "@/lib/shop";

const range = (a: number | null, b: number | null) =>
  a !== null && b !== null ? (a === b ? `${a}` : `${a}–${b}`) : a !== null ? `${a}+` : b !== null ? `≤ ${b}` : "–";

/** Measurements in cm, one row per size, in size order. */
export function SizeTable({ group, locale, t }: { group: SizeGroup; locale: Locale; t: Dictionary["sizeGuide"] }) {
  const hasHeight = group.options.some((o) => o.heightMin !== null || o.heightMax !== null);
  const hasChest = group.options.some((o) => o.chest !== null);
  const hasWaist = group.options.some((o) => o.waist !== null);
  if (!group.options.length) return null;
  if (!hasHeight && !hasChest && !hasWaist) {
    return <p className="rounded-2xl bg-surface px-4 py-3 text-[15px] text-ink-muted">{t.noMeasurements}</p>;
  }
  const cell = "px-3 py-3 text-center tabular-nums";
  return (
    <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
      <table className="w-full border-collapse text-[15px]">
        <thead className="bg-blue-50 text-blue-700">
          <tr>
            <th scope="col" className="px-3 py-3 text-left font-extrabold">{t.size}</th>
            {hasHeight ? <th scope="col" className={`${cell} font-extrabold`}>{t.height}<span className="block text-xs font-bold">cm</span></th> : null}
            {hasChest ? <th scope="col" className={`${cell} font-extrabold`}>{t.chest}<span className="block text-xs font-bold">cm</span></th> : null}
            {hasWaist ? <th scope="col" className={`${cell} font-extrabold`}>{t.waist}<span className="block text-xs font-bold">cm</span></th> : null}
          </tr>
        </thead>
        <tbody>
          {group.options.map((o, i) => (
            <tr key={o.id} className={i % 2 ? "bg-surface" : "bg-white"}>
              <th scope="row" className="px-3 py-3 text-left font-extrabold">{tx(o.label, locale)}</th>
              {hasHeight ? <td className={cell}>{range(o.heightMin, o.heightMax)}</td> : null}
              {hasChest ? <td className={cell}>{o.chest ?? "–"}</td> : null}
              {hasWaist ? <td className={cell}>{o.waist ?? "–"}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HowToMeasure({ t }: { t: Dictionary["sizeGuide"] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-lg font-extrabold">{t.howTitle}</h3>
      <ul className="flex flex-col gap-2 text-[15px] leading-relaxed text-ink-muted">
        <li>{t.howHeight}</li>
        <li>{t.howChest}</li>
        <li>{t.howWaist}</li>
      </ul>
    </div>
  );
}
