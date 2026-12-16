import Image from "next/image";
import Link from "next/link";
import mark from "@/assets/brand/mark.png";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

export default async function NotFound() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-4 rounded-[36px] px-6 py-12 text-center glass sm:mt-12">
      <Image src={mark} alt="" sizes="160px" className="w-40 opacity-90" />
      <h1 className="font-display text-4xl font-semibold tracking-[-0.02em]">{dict.notFound.title}</h1>
      <p className="text-lg text-ink-muted">{dict.notFound.text}</p>
      <Link
        href={`/${locale}/shop`}
        className="btn-primary mt-2 inline-flex min-h-14 items-center rounded-full px-7 text-[17px] font-extrabold no-underline"
      >
        {dict.notFound.back}
      </Link>
    </div>
  );
}
