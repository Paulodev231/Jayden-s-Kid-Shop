import Image from "next/image";
import Link from "next/link";
import mark from "@/assets/brand/mark.png";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

export default async function NotFound() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 pt-12 text-center">
      <Image src={mark} alt="" sizes="160px" className="w-40 opacity-90" />
      <h1 className="text-3xl font-extrabold tracking-tight">{dict.notFound.title}</h1>
      <p className="text-lg text-ink-muted">{dict.notFound.text}</p>
      <Link
        href={`/${locale}/shop`}
        className="mt-2 inline-flex min-h-13 items-center rounded-full bg-pink-500 px-7 text-[17px] font-extrabold text-white no-underline shadow-pink"
      >
        {dict.notFound.back}
      </Link>
    </div>
  );
}
