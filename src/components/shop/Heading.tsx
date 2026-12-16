import type { ReactNode } from "react";

/**
 * Top of every storefront page: small eyebrow, display-serif title, intro.
 * Each page gets its own, so moving between pages reads as moving between
 * rooms of the shop, not scrolling one long page.
 */
export function PageHero({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex animate-rise flex-col gap-3 pt-4 sm:pt-8">
      {eyebrow ? (
        <p className="eyebrow flex items-center gap-2 text-pink-600">
          <span aria-hidden="true" className="h-px w-6 bg-pink-500" />
          {eyebrow}
        </p>
      ) : null}
      <h1 className="font-display text-[2.35rem] leading-[1.06] font-semibold tracking-[-0.02em] sm:text-[3.4rem]">
        {title}
      </h1>
      {intro ? <p className="max-w-xl text-[17px] leading-relaxed text-ink-muted">{intro}</p> : null}
      {children}
    </header>
  );
}

/** Section heading inside a page, with an optional link on the right. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  action,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        {eyebrow ? <p className="eyebrow text-blue-600">{eyebrow}</p> : null}
        <h2 id={id} className="font-display text-[1.75rem] leading-tight font-semibold tracking-[-0.015em] sm:text-[2.1rem]">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}
