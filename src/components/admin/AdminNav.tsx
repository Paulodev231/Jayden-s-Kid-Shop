"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const tabs = [
  {
    href: "/admin",
    label: "Today",
    match: (p: string) => p === "/admin",
    icon: icon(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>),
  },
  {
    href: "/admin/orders",
    label: "Orders",
    match: (p: string) => p.startsWith("/admin/orders"),
    icon: icon(<><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>),
  },
  {
    href: "/admin/products",
    label: "Products",
    match: (p: string) => p.startsWith("/admin/products"),
    icon: icon(<path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c0 1.7-1.8 3-4 3S8 4.7 8 3Z" />),
  },
  {
    href: "/admin/sizes",
    label: "Sizes",
    match: (p: string) => p.startsWith("/admin/sizes"),
    icon: icon(<><rect x="2" y="7" width="20" height="10" rx="2" /><path d="M6 7v4M10 7v3M14 7v4M18 7v3" /></>),
  },
  {
    href: "/admin/more",
    label: "More",
    match: (p: string) =>
      ["/admin/more", "/admin/categories", "/admin/delivery", "/admin/settings"].some((x) => p.startsWith(x)),
    icon: icon(<><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>),
  },
];

/** Bottom tab bar: where a thumb can reach it with the phone in one hand. */
export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-5">
        {tabs.map((tab) => {
          const active = tab.match(pathname);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold no-underline ${
                  active ? "text-pink-600" : "text-ink-muted"
                }`}
              >
                {tab.icon}
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
