import { WhatsAppIcon } from "@/components/icons";
import { whatsappHref } from "@/lib/phone";

/** Green WhatsApp button. Renders nothing until the shop sets a number. */
export function WhatsAppButton({
  number,
  message,
  label,
  variant = "solid",
  className = "",
}: {
  number: string | null;
  message?: string;
  label: string;
  /** "soft": pale green, for a secondary action next to a pink button. */
  variant?: "solid" | "soft";
  className?: string;
}) {
  if (!number) return null;
  const look = variant === "solid" ? "btn-wa" : "bg-wa-50 text-wa ring-1 ring-wa/25 hover:bg-white";
  return (
    <a
      href={whatsappHref(number, message)}
      target="_blank"
      rel="noopener"
      className={`${look} inline-flex min-h-13 items-center justify-center gap-2.5 rounded-full px-6 text-[16px] font-extrabold no-underline transition-transform active:scale-[0.98] ${className}`}
    >
      <WhatsAppIcon className="size-[22px] shrink-0" />
      {label}
    </a>
  );
}

/** Desktop: floating button, bottom right. Phones use the bottom bar instead. */
export function WhatsAppFloat({ number, message, label }: { number: string | null; message: string; label: string }) {
  if (!number) return null;
  return (
    <a
      href={whatsappHref(number, message)}
      target="_blank"
      rel="noopener"
      aria-label={label}
      className="btn-wa fixed right-6 bottom-6 z-40 hidden h-14 items-center gap-2.5 rounded-full pr-6 pl-5 font-extrabold no-underline transition-transform hover:-translate-y-0.5 md:inline-flex"
    >
      <WhatsAppIcon className="size-6" />
      WhatsApp
    </a>
  );
}
