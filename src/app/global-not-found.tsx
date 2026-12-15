import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import mark from "@/assets/brand/mark.png";
import { nunito } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page introuvable · Page not found",
  robots: { index: false },
};

/**
 * Unknown URLs. There is no single root layout (shop and admin have their
 * own), so this page brings its own <html>. Both languages, because the
 * address didn't say which one.
 */
export default function GlobalNotFound() {
  return (
    <html lang="fr" className={nunito.variable}>
      <body className="grid min-h-dvh place-items-center bg-ground px-4 text-ink antialiased">
        <main className="flex max-w-md flex-col items-center gap-4 text-center">
          <Image src={mark} alt="" sizes="160px" className="w-40" />
          <h1 className="text-3xl font-extrabold tracking-tight">Page introuvable</h1>
          <p className="text-lg text-ink-muted" lang="en">
            Page not found
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/fr/shop"
              className="inline-flex min-h-13 items-center rounded-full bg-pink-500 px-6 font-extrabold text-white no-underline shadow-pink"
            >
              Voir la boutique
            </Link>
            <Link
              href="/en/shop"
              lang="en"
              className="inline-flex min-h-13 items-center rounded-full px-6 font-extrabold text-ink no-underline ring-1 ring-line"
            >
              Go to the shop
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
