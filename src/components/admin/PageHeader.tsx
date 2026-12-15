import Link from "next/link";
import type { ReactNode } from "react";

/** Title row for admin screens, with an optional back link and action. */
export function PageHeader({
  title,
  back,
  action,
  subtitle,
}: {
  title: string;
  back?: { href: string; label: string };
  action?: ReactNode;
  subtitle?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-2">
      {back ? (
        <Link
          href={back.href}
          className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-full px-2 text-sm font-bold text-blue-600 no-underline"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
          {back.label}
        </Link>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {action}
      </div>
      {subtitle ? <div className="text-[15px] text-ink-muted">{subtitle}</div> : null}
    </div>
  );
}
