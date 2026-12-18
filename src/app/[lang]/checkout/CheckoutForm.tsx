"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { placeOrder, type PlaceOrderError } from "@/app/[lang]/shop-actions";
import { useQuote } from "@/components/shop/useQuote";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/format";
import { cart, lineKey, useCart } from "@/lib/cart";
import { tx } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";
import { normalizeCameroonPhone } from "@/lib/phone";
import { useSafeAction } from "@/lib/use-safe-action";

type Zone = { id: string; name: string; eta: string; fee: number };
type Details = { name: string; phone: string; email: string; address: string; zoneId: string };
const DETAILS_KEY = "jks:checkout:v1";
const EMPTY: Details = { name: "", phone: "", email: "", address: "", zoneId: "" };
const noop = () => () => {};

function savedDetails(): Details {
  try {
    const raw = JSON.parse(localStorage.getItem(DETAILS_KEY) ?? "null") as Partial<Details> | null;
    if (!raw) return EMPTY;
    const s = (v: unknown) => (typeof v === "string" ? v.slice(0, 500) : "");
    return { name: s(raw.name), phone: s(raw.phone), email: s(raw.email), address: s(raw.address), zoneId: s(raw.zoneId) };
  } catch {
    return EMPTY;
  }
}

export function CheckoutForm({
  locale,
  zones,
  freeFrom,
  t,
  common,
  sizeGuideLabel,
  sizeLabel,
  continueLabel,
}: {
  locale: Locale;
  zones: Zone[];
  freeFrom: number | null;
  t: Dictionary["checkout"];
  common: Dictionary["common"];
  sizeGuideLabel: string;
  sizeLabel: string;
  continueLabel: string;
}) {
  const router = useRouter();
  const lines = useCart();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const { unavailable, refresh } = useQuote(lines);
  const [v, setV] = useState<Details>(EMPTY);
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [policy, setPolicy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<PlaceOrderError, string>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const submit = useSafeAction(placeOrder);
  const form = useRef<HTMLFormElement>(null);
  const restored = useRef(false);

  // Returning customers: their details from last time, on this phone only.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const saved = savedDetails();
    const zoneOk = zones.some((z) => z.id === saved.zoneId);
    const initial = { ...saved, zoneId: zoneOk ? saved.zoneId : zones.length === 1 ? zones[0].id : "" };
    setV(initial);
  }, [zones]);

  useEffect(() => {
    if (!restored.current) return;
    try {
      localStorage.setItem(DETAILS_KEY, JSON.stringify(v));
    } catch {}
  }, [v]);

  const set = (k: keyof Details) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setV((old) => ({ ...old, [k]: e.target.value }));
    setErrors((old) => ({ ...old, [k === "zoneId" ? "zone" : k]: undefined }));
  };

  const live = lines.filter((l) => !unavailable.has(lineKey(l)));
  const dropped = lines.filter((l) => unavailable.has(lineKey(l)));
  const subtotal = live.reduce((s, l) => s + l.price * l.qty, 0);
  // No zones: the shop agrees the delivery fee and time by phone/WhatsApp.
  const agreeLater = zones.length === 0;
  const zone = zones.find((z) => z.id === v.zoneId);
  const free = freeFrom !== null && subtotal >= freeFrom;
  const fee = zone ? (free ? 0 : zone.fee) : null;
  const total = subtotal + (fee ?? 0);

  function validate() {
    const e: Partial<Record<PlaceOrderError, string>> = {};
    if (v.name.trim().length < 2) e.name = t.errName;
    if (!normalizeCameroonPhone(v.phone)) e.phone = t.errPhone;
    if (v.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email.trim())) e.email = t.errEmail;
    if (!agreeLater && !zone) e.zone = t.errZone;
    if (v.address.trim().length < 3) e.address = t.errAddress;
    if (!policy) e.policy = t.errPolicy;
    return e;
  }

  async function onSubmit() {
    setBanner(null);
    if (!live.length) return setBanner(t.errUnavailable);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    const result = await submit.run({
      locale,
      name: v.name,
      phone: v.phone,
      email: v.email,
      address: v.address,
      zoneId: agreeLater ? "" : v.zoneId,
      note,
      website,
      policyAccepted: policy,
      items: live.map((l) => ({ variantId: l.variantId, qty: l.qty, color: l.color })),
    });
    if (!result) return setBanner(t.errNetwork);
    if (result.ok) {
      setPlaced(true);
      cart.clear();
      router.replace(`/${locale}/order/${result.token}`);
      return;
    }
    const map: Record<PlaceOrderError, string> = {
      name: t.errName,
      phone: t.errPhone,
      email: t.errEmail,
      address: t.errAddress,
      zone: t.errZone,
      policy: t.errPolicy,
      cart: t.errGeneric,
      stock: t.errStock,
      unavailable: t.errUnavailable,
      color: t.errColor,
      tooMany: t.errTooMany,
      closed: t.closed,
      generic: t.errGeneric,
    };
    if (["name", "phone", "email", "address", "zone", "policy"].includes(result.error)) {
      setErrors({ [result.error]: map[result.error] });
    } else {
      setBanner(map[result.error]);
      if (result.error === "stock" || result.error === "unavailable" || result.error === "color") void refresh();
    }
  }

  if (!hydrated) return <div className="h-96 animate-pulse rounded-[24px] bg-surface" />;
  if (placed) return <p className="rounded-[24px] bg-blue-50 px-6 py-10 text-center text-lg font-bold text-blue-700">{t.placing}</p>;
  if (!lines.length) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[28px] bg-pink-50 px-6 py-12 text-center">
        <p className="text-lg font-bold">{t.emptyCart}</p>
        <Link href={`/${locale}/shop`} className="font-extrabold">
          {continueLabel}
        </Link>
      </div>
    );
  }

  return (
    <form
      ref={form}
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit();
      }}
    >
      {banner ? (
        <p role="alert" className="rounded-2xl bg-pink-50 px-4 py-3 font-bold text-pink-700">
          {banner}
        </p>
      ) : null}

      <Card title={t.contactTitle}>
        <Input id="name" label={t.name} autoComplete="name" value={v.name} onChange={set("name")} error={errors.name} />
        <Input
          id="phone"
          label={t.phone}
          hint={t.phoneHint}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="6XX XX XX XX"
          value={v.phone}
          onChange={set("phone")}
          error={errors.phone}
        />
        <Input
          id="email"
          label={t.email}
          hint={t.emailHint}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          value={v.email}
          onChange={set("email")}
          error={errors.email}
        />
      </Card>

      <Card title={t.deliveryTitle}>
        {agreeLater ? (
          <p className="rounded-2xl bg-blue-50 p-4 text-[15px] font-bold text-blue-700">{t.deliveryAgreed}</p>
        ) : (
        <fieldset aria-invalid={Boolean(errors.zone)} tabIndex={-1} className="flex flex-col gap-2 outline-none">
          <legend className="sr-only">{t.deliveryTitle}</legend>
          {zones.map((z) => {
            const checked = v.zoneId === z.id;
            return (
              <label
                key={z.id}
                className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 ring-2 transition-colors ${
                  checked ? "bg-blue-50 ring-blue-500" : "bg-white ring-ink/10"
                }`}
              >
                <input
                  type="radio"
                  name="zone"
                  value={z.id}
                  checked={checked}
                  onChange={set("zoneId")}
                  className="size-5 accent-blue-600"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">{z.name}</span>
                  {z.eta ? <span className="block text-sm text-ink-muted">{z.eta}</span> : null}
                </span>
                <span className="shrink-0 font-extrabold tabular-nums">
                  {z.fee === 0 || free ? common.free : formatFCFA(z.fee)}
                </span>
              </label>
            );
          })}
          {errors.zone ? <p className="text-sm font-bold text-pink-700">{errors.zone}</p> : null}
        </fieldset>
        )}
        {!agreeLater && freeFrom !== null && !free ? (
          <p className="text-sm font-bold text-pink-700">{fill(t.freeFrom, { amount: formatFCFA(freeFrom) })}</p>
        ) : null}
        <TextArea id="address" label={t.address} hint={t.addressHint} value={v.address} onChange={set("address")} error={errors.address} />
        <TextArea id="note" label={t.note} value={note} onChange={(e) => setNote(e.target.value)} />
        {/* Honeypot: hidden from people, filled by bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>
      </Card>

      <Card title={t.summaryTitle}>
        {dropped.length ? (
          <p role="status" className="rounded-2xl bg-pink-50 p-3 text-[15px] font-bold text-pink-700">
            {fill(t.droppedItems, {
              items: dropped.map((l) => `${tx(l.name, locale)} (${[tx(l.size, locale), l.color].filter(Boolean).join(", ")})`).join(", "),
            })}
          </p>
        ) : null}
        <ul className="flex flex-col gap-2">
          {live.map((l) => (
            <li key={lineKey(l)} className="flex justify-between gap-3 text-[15px]">
              <span className="min-w-0">
                <span className="font-bold">{tx(l.name, locale)}</span>
                <span className="text-ink-muted">
                  {" "}
                  · {fill(sizeLabel, { size: tx(l.size, locale) })}
                  {l.color ? ` · ${l.color}` : null} × {l.qty}
                </span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">{formatFCFA(l.price * l.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1.5 border-t border-line pt-3 text-[15px]">
          <div className="flex justify-between">
            <dt>{t.subtotal}</dt>
            <dd className="font-bold tabular-nums">{formatFCFA(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t.deliveryFee}</dt>
            <dd className={agreeLater ? "text-right font-bold text-ink-muted" : "font-bold tabular-nums"}>
              {agreeLater ? t.deliveryLater : fee === null ? "–" : fee === 0 ? common.free : formatFCFA(fee)}
            </dd>
          </div>
          <div className="flex justify-between pt-1 text-xl">
            <dt className="font-extrabold">{t.total}</dt>
            <dd className="font-extrabold tabular-nums">{formatFCFA(total)}</dd>
          </div>
        </dl>
      </Card>

      <div className="flex flex-col gap-2">
        <label
          className={`flex cursor-pointer gap-3 rounded-2xl p-4 ring-2 ${errors.policy ? "bg-pink-50 ring-pink-500" : policy ? "bg-blue-50 ring-blue-500" : "bg-white ring-line"}`}
        >
          <input
            type="checkbox"
            checked={policy}
            aria-invalid={Boolean(errors.policy)}
            onChange={(e) => {
              setPolicy(e.target.checked);
              setErrors((o) => ({ ...o, policy: undefined }));
            }}
            className="mt-0.5 size-6 shrink-0 accent-pink-600"
          />
          <span className="text-[15px] leading-relaxed font-bold">{t.policy}</span>
        </label>
        <Link href={`/${locale}/size-guide`} target="_blank" className="w-fit px-1 text-sm font-bold">
          {sizeGuideLabel} ↗
        </Link>
        {errors.policy ? <p className="text-sm font-bold text-pink-700">{errors.policy}</p> : null}
      </div>

      <button
        type="submit"
        disabled={submit.pending}
        className="btn-primary min-h-15 rounded-full px-6 text-lg font-extrabold transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        {submit.pending ? t.placing : `${t.placeOrder} · ${formatFCFA(total)}`}
      </button>
      <p className="text-center text-sm text-ink-muted">{t.payNext}</p>
    </form>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-4 rounded-[28px] p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const fieldClass = (error?: string) =>
  `w-full rounded-2xl border bg-white px-4 text-base outline-none focus:ring-4 ${
    error ? "border-pink-500 focus:ring-pink-100" : "border-line focus:border-blue-500 focus:ring-blue-100"
  }`;

function Input({
  id,
  label,
  hint,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[15px] font-bold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`${fieldClass(error)} h-13`}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm font-bold text-pink-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function TextArea({
  id,
  label,
  hint,
  error,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; label: string; hint?: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[15px] font-bold">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`${fieldClass(error)} py-3 leading-relaxed`}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm font-bold text-pink-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
