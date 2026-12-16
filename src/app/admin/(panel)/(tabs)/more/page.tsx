import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/PageHeader";

export const metadata: Metadata = { title: "More" };

const links = [
  { href: "/admin/categories", title: "Categories", text: "Robes, ensembles… and their order in the shop" },
  { href: "/admin/delivery", title: "Delivery zones", text: "Optional. Leave empty to agree delivery by phone or WhatsApp" },
  { href: "/admin/settings", title: "Settings", text: "Mobile Money numbers, contact details, unpaid orders" },
];

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <ul className="flex flex-col divide-y divide-line rounded-[24px] bg-white shadow-soft ring-1 ring-line">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="flex min-h-18 items-center gap-3 px-4 py-3 text-ink no-underline">
              <span className="flex-1">
                <span className="block font-extrabold">{link.title}</span>
                <span className="block text-sm text-ink-muted">{link.text}</span>
              </span>
              <svg viewBox="0 0 24 24" className="size-5 text-ink-muted" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
