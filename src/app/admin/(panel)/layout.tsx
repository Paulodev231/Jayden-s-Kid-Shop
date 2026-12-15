import Image from "next/image";
import Link from "next/link";
import kids from "@/assets/brand/kids.png";
import { signOut } from "../actions";

/**
 * Chrome for every signed-in admin screen. Static, so it appears instantly;
 * each page streams its data in below. Phone first: one column, 44px+ taps.
 */
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-saturate-150">
        <Link href="/admin" className="flex items-center gap-2 text-ink no-underline">
          <Image src={kids} alt="" className="size-9" sizes="36px" />
          <span className="text-lg font-extrabold tracking-tight">Admin</span>
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="min-h-11 rounded-full px-4 text-sm font-bold text-ink-muted ring-1 ring-line"
          >
            Sign out
          </button>
        </form>
      </header>
      <main className="flex-1 px-4 py-5">{children}</main>
    </div>
  );
}
