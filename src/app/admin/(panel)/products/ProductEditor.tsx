"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { deleteProduct, saveProduct } from "@/app/admin/product-actions";
import { Field } from "@/components/admin/Field";
import { MoneyField } from "@/components/admin/MoneyField";
import { PhotoList } from "@/components/admin/PhotoList";
import { SaveBar } from "@/components/admin/SaveBar";
import { Button, ErrorNote, NETWORK_ERROR, PlusIcon, Select, Sheet, Stepper, TextArea, Toggle } from "@/components/admin/ui";
import { type StoredPhoto, savablePhotos, usePhotos } from "@/components/admin/usePhotos";
import { MAX_COLORS, PRODUCT_IMAGES_BUCKET } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";
import { type AgeUnit, type EditorSize, MAX_SIZES, type SizeRow, ageLabel, nextSizeRow, toSizeRow } from "@/lib/sizes";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { useSafeAction } from "@/lib/use-safe-action";
import { AUDIENCE_CHOICES, LAST_EDITED_KEY } from "./shared";

export type EditorOptions = {
  categories: { id: string; name: string }[];
};

export type EditorProduct = {
  id: string;
  slug: string;
  name_fr: string | null;
  name_en: string | null;
  description_fr: string | null;
  description_en: string | null;
  fabric_fr: string | null;
  fabric_en: string | null;
  care_fr: string | null;
  care_en: string | null;
  category_id: string | null;
  size_group_id: string | null;
  price: number | null;
  badge: string | null;
  audience: string | null;
  is_active: boolean;
  sizes: EditorSize[];
  /** Missing on a database without the latest schema.sql. */
  colors?: string[];
  images: StoredPhoto[];
};

type Form = {
  name_fr: string;
  name_en: string;
  price: string;
  category_id: string;
  badge: string;
  audience: string;
  is_active: boolean;
  description_fr: string;
  description_en: string;
  fabric_fr: string;
  fabric_en: string;
  care_fr: string;
  care_en: string;
  sizes: SizeRow[];
  colors: string[];
};

type TextKey = Exclude<keyof Form, "is_active" | "sizes" | "colors">;

type Draft = {
  v: 4;
  id: string;
  at: number;
  form: Form;
  photos: StoredPhoto[];
  newPaths: string[];
};

let rowCount = 0;
const rowKey = () => `size-${Date.now().toString(36)}-${++rowCount}`;
const toRows = (sizes: EditorSize[]) => sizes.map((s) => toSizeRow(s, rowKey()));

function toForm(product: EditorProduct | null): Form {
  return {
    name_fr: product?.name_fr ?? "",
    name_en: product?.name_en ?? "",
    price: product?.price ? String(product.price) : "",
    category_id: product?.category_id ?? "",
    badge: product?.badge ?? "",
    audience: product?.audience ?? "",
    is_active: product?.is_active ?? false,
    description_fr: product?.description_fr ?? "",
    description_en: product?.description_en ?? "",
    fabric_fr: product?.fabric_fr ?? "",
    fabric_en: product?.fabric_en ?? "",
    care_fr: product?.care_fr ?? "",
    care_en: product?.care_en ?? "",
    sizes: toRows(product?.sizes ?? []),
    colors: product?.colors ?? [],
  };
}

const draftKey = (isNew: boolean, id: string) => `jks:product-draft:${isNew ? "new" : id}`;

function readDraft(key: string): Draft | null {
  try {
    const raw = localStorage.getItem(key);
    const draft = raw ? (JSON.parse(raw) as Draft) : null;
    return draft?.v === 4 ? draft : null;
  } catch {
    return null;
  }
}

export function ProductEditor({
  id: initialId,
  product,
  options,
  unfinished = [],
}: {
  id: string;
  product: EditorProduct | null;
  options: EditorOptions;
  /** Products still to finish, in list order (for "Save and next"). */
  unfinished?: string[];
}) {
  const router = useRouter();
  const isNew = product === null;
  const [id, setId] = useState(initialId);
  const [saved, setSaved] = useState(() => toForm(product));
  const [form, setForm] = useState(saved);
  const [savedPhotos, setSavedPhotos] = useState<StoredPhoto[]>(product?.images ?? []);
  const photos = usePhotos(id, product?.images ?? []);
  const [status, setStatus] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [offer, setOffer] = useState<Draft | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useSafeAction(saveProduct);
  const remove = useSafeAction(deleteProduct);

  const photosToSave = useMemo(() => savablePhotos(photos.photos), [photos.photos]);
  const failedPhotos = photos.photos.filter((p) => p.status === "failed").length;
  const dirty =
    JSON.stringify(form) !== JSON.stringify(saved) ||
    JSON.stringify(photosToSave) !== JSON.stringify(savedPhotos) ||
    photos.busy;

  // ------------------------------------------------------------ draft
  // Typed text is copied to this phone as she goes. If the page is closed,
  // the battery dies or the browser reloads, it's offered back next time.
  const key = draftKey(isNew, id);
  const checkedDraft = useRef(false);
  useEffect(() => {
    if (checkedDraft.current) return;
    checkedDraft.current = true;
    const draft = readDraft(key);
    // localStorage only exists in the browser, so this can't happen during
    // render without a hydration mismatch. Runs once, after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (draft && (isNew || draft.id === id)) setOffer(draft);
  }, [key, id, isNew]);

  useEffect(() => {
    if (offer) return; // don't overwrite a draft she hasn't decided about
    const timer = setTimeout(() => {
      try {
        if (!dirty) return localStorage.removeItem(key);
        const draft: Draft = {
          v: 4,
          id,
          at: Date.now(),
          form,
          photos: photosToSave,
          newPaths: photos.photos.filter((p) => p.isNew && p.status === "uploaded").map((p) => p.path!),
        };
        localStorage.setItem(key, JSON.stringify(draft));
      } catch {
        // Storage full or private mode: the form still works, just no draft.
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [dirty, form, photosToSave, photos.photos, id, key, offer]);

  function restoreDraft(draft: Draft) {
    setId(draft.id);
    setForm(draft.form);
    photos.replace(draft.photos, new Set(draft.newPaths));
    setOffer(null);
    setStatus({ tone: "info", text: "Restored. Check it, then tap Save." });
  }

  function discardDraft(draft: Draft) {
    localStorage.removeItem(key);
    // Photos uploaded for that draft and never saved: tidy them away.
    if (draft.newPaths.length) {
      void getBrowserSupabase().storage.from(PRODUCT_IMAGES_BUCKET).remove(draft.newPaths);
    }
    setOffer(null);
  }

  // ------------------------------------------------------------ fields
  const set = <K extends keyof Form>(k: K, value: Form[K]) => {
    setStatus(null);
    setForm((old) => ({ ...old, [k]: value }));
  };
  const text = (k: TextKey) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      set(k, e.target.value),
  });

  // ------------------------------------------------------------ save
  /** Returns true when everything was saved. */
  async function onSave(): Promise<boolean> {
    if (photos.busy) {
      setStatus({ tone: "info", text: "Wait for the photos to finish uploading." });
      return false;
    }
    setStatus(null);
    const sentPhotos = photosToSave;
    const result = await save.run({
      id,
      ...form,
      // Each size carries the stock read from the database: saving sends the
      // change, so a sale made while she was editing isn't overwritten.
      sizes: form.sizes,
      images: sentPhotos,
    });
    if (!result) {
      setStatus({ tone: "error", text: NETWORK_ERROR });
      return false;
    }
    if (!result.ok) {
      setStatus({ tone: "error", text: result.error });
      return false;
    }

    localStorage.removeItem(key);
    if (isNew) {
      router.replace(`/admin/products/${result.id}?created=1`);
      return true;
    }
    const nextForm = { ...form, sizes: toRows(result.sizes) };
    setForm(nextForm);
    setSaved(nextForm);
    setSavedPhotos(sentPhotos);
    photos.markSaved(result.imagePaths);
    setStatus({
      tone: "ok",
      text: failedPhotos
        ? `Saved, without the ${failedPhotos} photo${failedPhotos === 1 ? "" : "s"} that failed.`
        : "Saved.",
    });
    router.refresh();
    return true;
  }

  // ------------------------------------------------------------ next item
  // Remember this item so the Products list can point at it on the way back.
  useEffect(() => {
    if (isNew) return;
    try {
      sessionStorage.setItem(LAST_EDITED_KEY, id);
    } catch {
      // private mode: no highlight
    }
  }, [id, isNew]);

  const queuePos = unfinished.indexOf(id);
  const nextId =
    queuePos >= 0
      ? (unfinished[queuePos + 1] ?? (unfinished[0] !== id ? unfinished[0] : null))
      : (unfinished[0] ?? null);
  const [moving, setMoving] = useState(false);

  async function goNext() {
    if (!nextId) return;
    if (dirty && !(await onSave())) return;
    setMoving(true);
    router.push(`/admin/products/${nextId}`);
  }

  async function onDelete() {
    const result = await remove.run(id);
    if (!result) return setStatus({ tone: "error", text: NETWORK_ERROR });
    if (!result.ok) return setStatus({ tone: "error", text: result.error });
    localStorage.removeItem(key);
    router.replace("/admin/products");
  }

  const displayName = form.name_fr.trim() || form.name_en.trim();
  const ready = photosToSave.length > 0 && !!displayName && !!form.price && form.sizes.length > 0;
  const readiness = [
    { label: "A photo", done: photosToSave.length > 0 },
    { label: "A name", done: !!displayName },
    { label: "A price", done: !!form.price },
    { label: "Sizes", done: form.sizes.length > 0 },
  ];
  const moreFilled = [form.description_fr, form.fabric_fr, form.care_fr, form.badge, form.name_en, form.description_en, form.fabric_en, form.care_en].some(Boolean);
  const justCreated = useSearchParams().get("created") === "1" && !dirty;

  const stockTotal = form.sizes.reduce((sum, s) => sum + s.stock, 0);
  const setSize = (key: string, change: Partial<SizeRow>) =>
    set("sizes", form.sizes.map((s) => (s.key === key ? { ...s, ...change } : s)));

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave();
      }}
    >
      {offer ? (
        <div className="flex flex-col gap-3 rounded-[24px] bg-blue-50 p-5 ring-1 ring-blue-200" role="status">
          <p className="font-bold">
            You have unsaved changes from {new Date(offer.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => restoreDraft(offer)}>Restore them</Button>
            <Button variant="secondary" onClick={() => discardDraft(offer)}>
              Discard
            </Button>
          </div>
        </div>
      ) : null}

      <Identity
        photo={photos.photos[0]?.preview ?? null}
        name={displayName}
        price={form.price ? formatFCFA(Number(form.price)) : null}
        isNew={isNew}
        shown={saved.is_active}
      />

      {!isNew && nextId ? (
        <div className="-mt-2 flex items-center justify-between gap-3 rounded-[20px] bg-pink-50 px-4 py-2.5 ring-1 ring-pink-200">
          <p className="text-sm font-bold text-pink-700">
            {queuePos >= 0
              ? `To finish: item ${queuePos + 1} of ${unfinished.length}`
              : `${unfinished.length} item${unfinished.length === 1 ? "" : "s"} still to finish`}
          </p>
          <Button className="min-h-11 shrink-0 px-4" disabled={moving || save.pending || photos.busy} onClick={goNext}>
            {dirty ? "Save and next" : "Next"}
            <span aria-hidden="true">→</span>
          </Button>
        </div>
      ) : null}

      {justCreated ? (
        <p role="status" className="rounded-[20px] bg-blue-50 px-4 py-3 text-[15px] font-bold text-blue-700 ring-1 ring-blue-200">
          Saved. You can come back to it any time from Products to add more.
        </p>
      ) : null}

      <Section step={1} title="Photos" text="The first photo is the one customers see first.">
        <PhotoList
          photos={photos.photos}
          onAdd={(files) => {
            setStatus(null);
            return photos.add(files);
          }}
          onRetry={photos.retry}
          onRemove={photos.remove}
          onMove={photos.move}
          onMakeMain={photos.makeMain}
        />
      </Section>

      <Section
        step={2}
        title="Name and price"
        text={isNew ? "A photo or a name is enough to save. Everything else can be added later." : undefined}
      >
        <Field id="name-fr" label="Name" placeholder="Robe à fleurs" {...text("name_fr")} />
        <MoneyField id="price" label="Price" value={form.price} onChange={(digits) => set("price", digits)} />
      </Section>

      <Section step={3} title="Girls or boys" text="Customers can filter the shop by girls or boys.">
        <div role="group" aria-label="Who it is for" className="grid grid-cols-2 gap-2">
          {AUDIENCE_CHOICES.map((a) => {
            const active = form.audience === a.value;
            return (
              <button
                key={a.value}
                type="button"
                aria-pressed={active}
                onClick={() => set("audience", a.value)}
                className={`min-h-13 rounded-2xl px-3 text-base font-extrabold ring-1 transition-colors ${
                  active ? a.active : "bg-white text-ink ring-line"
                }`}
              >
                {a.label}
              </button>
            );
          })}
        </div>
        <Select id="category" label="Category (optional)" {...text("category_id")}>
          <option value="">No category</option>
          {options.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Section>

      <Section
        step={4}
        title="Sizes and stock"
        text={
          form.sizes.length
            ? `${stockTotal} in stock in total. Sizes with 0 show as sold out.`
            : "Can be added later. Needed before it can be shown in the shop."
        }
      >
        {form.sizes.length ? (
          <ol className="flex flex-col gap-3">
            {form.sizes.map((size, i) => (
              <SizeCard
                key={size.key}
                n={i + 1}
                size={size}
                onChange={(change) => setSize(size.key, change)}
                onRemove={() => set("sizes", form.sizes.filter((s) => s.key !== size.key))}
              />
            ))}
          </ol>
        ) : null}
        {form.sizes.length < MAX_SIZES ? (
          <Button
            variant="secondary"
            data-testid="add-size"
            onClick={() => set("sizes", [...form.sizes, nextSizeRow(form.sizes.at(-1), rowKey())])}
          >
            <PlusIcon />
            {form.sizes.length ? "Add another size" : "Add a size"}
          </Button>
        ) : null}
      </Section>

      <Section
        step={5}
        title="Colours (optional)"
        text="Leave empty if it comes in one colour. Customers pick the colour they prefer; stock stays per size."
      >
        <ColorList colors={form.colors} onChange={(colors) => set("colors", colors)} />
      </Section>

      <details
        className="group rounded-[24px] bg-white shadow-soft ring-1 ring-line"
        open={moreFilled || undefined}
      >
        <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-lg font-extrabold tracking-tight">More details</span>
            <span className="block text-sm text-ink-muted">Optional: description, fabric, care, English text, label</span>
          </span>
          <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <div className="flex flex-col gap-4 px-5 pb-5">
          <TextArea id="desc-fr" label="Description" rows={4} {...text("description_fr")} />
          <Field id="fabric-fr" label="Fabric" placeholder="100 % coton" {...text("fabric_fr")} />
          <Field id="care-fr" label="Care" placeholder="Lavage à 30 °C" {...text("care_fr")} />
          <Select id="badge" label="Label on the photo" {...text("badge")}>
            <option value="">None</option>
            <option value="new">New</option>
            <option value="bestseller">Bestseller</option>
          </Select>
          <div className="mt-2 border-t border-line pt-4">
            <p className="font-extrabold">In English</p>
            <p className="text-sm text-ink-muted">For customers who switch the shop to English. Left empty, they see the text above.</p>
          </div>
          <Field id="name-en" label="Name in English" placeholder="Flower dress" {...text("name_en")} />
          <TextArea id="desc-en" label="Description in English" rows={4} {...text("description_en")} />
          <Field id="fabric-en" label="Fabric in English" placeholder="100% cotton" {...text("fabric_en")} />
          <Field id="care-en" label="Care in English" placeholder="Wash at 30 °C" {...text("care_en")} />
        </div>
      </details>

      <Section title="In the shop">
        <ul className="flex flex-col gap-1.5">
          {readiness.map((item) => (
            <li key={item.label} className="flex items-center gap-2.5 text-[15px]">
              <span
                aria-hidden="true"
                className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-black ${
                  item.done ? "bg-blue-600 text-white" : "bg-pink-50 text-pink-700 ring-1 ring-pink-200"
                }`}
              >
                {item.done ? "✓" : "!"}
              </span>
              <span className={item.done ? "" : "font-bold"}>
                {item.label}
                <span className="sr-only">{item.done ? ": done" : ": missing"}</span>
              </span>
            </li>
          ))}
        </ul>
        {form.sizes.length && stockTotal === 0 ? (
          <p className="rounded-2xl bg-pink-50 px-4 py-3 text-[15px] font-bold text-pink-700 ring-1 ring-pink-200" role="note">
            Every size is at 0, so customers see it as <span className="whitespace-nowrap">“Sold out”</span>. Enter
            how many you have of each size in step 4.
          </p>
        ) : null}
        <Toggle
          label={form.is_active ? "Shown in the shop" : "Hidden from the shop"}
          checked={form.is_active}
          disabled={!ready && !form.is_active}
          onChange={(next) => set("is_active", next)}
        />
        <p className="-mt-2 text-sm text-ink-muted">
          {form.is_active
            ? "Customers can see and order it."
            : ready
              ? "Only you can see it. Switch it on when you're ready."
              : "Only you can see it. Add what's missing above to show it."}
        </p>
      </Section>

      {!isNew ? (
        <div className="flex flex-col gap-2 px-1">
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Delete this product
          </Button>
          <p className="text-center text-sm text-ink-muted">
            To stop selling it for now, hide it instead.
          </p>
        </div>
      ) : null}

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this product?">
        <div className="flex flex-col gap-4">
          <p className="text-[15px]">
            Its photos and stock are deleted too. Past orders keep their own copy of the name, size and price.
          </p>
          <ErrorNote>{remove.networkError ? NETWORK_ERROR : null}</ErrorNote>
          <Button variant="danger" disabled={remove.pending} onClick={onDelete}>
            {remove.pending ? "Deleting…" : "Yes, delete it"}
          </Button>
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            Keep it
          </Button>
        </div>
      </Sheet>

      <SaveBar
        dirty={dirty}
        pending={save.pending}
        status={
          status ??
          (photos.busy
            ? { tone: "info", text: "Photos uploading… Save when they're done." }
            : failedPhotos
              ? { tone: "error", text: `${failedPhotos} photo${failedPhotos === 1 ? "" : "s"} failed. Retry or remove.` }
              : null)
        }
        label={isNew ? "Create" : "Save"}
        disabled={photos.busy || (!dirty && !isNew)}
        onSave={onSave}
      />
    </form>
  );
}

/** Common colours, one tap to add. In French: the shop's main language. */
const COLOR_SUGGESTIONS = ["Rose", "Bleu", "Blanc", "Jaune", "Rouge", "Vert", "Noir", "Gris", "Beige", "Multicolore"];

function ColorList({ colors, onChange }: { colors: string[]; onChange: (colors: string[]) => void }) {
  const [typed, setTyped] = useState("");
  const has = (c: string) => colors.some((x) => x.toLocaleLowerCase("fr") === c.toLocaleLowerCase("fr"));
  const full = colors.length >= MAX_COLORS;
  const add = (c: string) => {
    const name = c.trim().replace(/\s+/g, " ").slice(0, 30);
    if (name && !has(name) && !full) onChange([...colors, name]);
    setTyped("");
  };
  const suggestions = COLOR_SUGGESTIONS.filter((c) => !has(c));
  return (
    <div className="flex flex-col gap-4">
      {colors.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Colours of this item">
          {colors.map((c) => (
            <li key={c} className="flex items-center rounded-full bg-blue-50 pl-4 font-extrabold text-blue-700 ring-1 ring-blue-200">
              {c}
              <button
                type="button"
                onClick={() => onChange(colors.filter((x) => x !== c))}
                aria-label={`Remove colour ${c}`}
                className="grid size-11 place-items-center rounded-full text-lg"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-ink-muted">No colours: customers just pick a size.</p>
      )}
      {!full ? (
        <>
          <div className="flex gap-2">
            <input
              id="color-new"
              aria-label="New colour"
              placeholder="Type a colour, e.g. Bleu ciel"
              maxLength={30}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(typed);
                }
              }}
              className="h-13 min-w-0 flex-1 rounded-2xl border border-line bg-white px-4 text-base outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
            <Button variant="secondary" className="shrink-0 px-5" disabled={!typed.trim()} onClick={() => add(typed)}>
              Add
            </Button>
          </div>
          {suggestions.length ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-bold text-ink-muted">Or tap to add:</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => add(c)}
                    className="min-h-11 rounded-full bg-white px-4 text-[15px] font-bold text-ink ring-1 ring-line hover:ring-ink/40"
                  >
                    + {c}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

const numberInput =
  "h-12 w-16 rounded-xl border border-line bg-white text-center text-lg font-extrabold tabular-nums outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

/** One size: age range, optional height range in cm, and how many she has. */
function SizeCard({
  n,
  size,
  onChange,
  onRemove,
}: {
  n: number;
  size: SizeRow;
  onChange: (change: Partial<SizeRow>) => void;
  onRemove: () => void;
}) {
  const id = `size-${size.key}`;
  const digits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);
  const from = size.ageFrom === "" ? null : Number(size.ageFrom);
  const to = size.ageTo === "" ? null : Number(size.ageTo);
  const preview = from !== null ? ageLabel(from, to, size.unit).fr : size.oldLabel;
  const units: { value: AgeUnit; label: string }[] = [
    { value: "years", label: "Years" },
    { value: "months", label: "Months" },
  ];
  return (
    <li className="flex flex-col gap-3 rounded-[20px] bg-surface p-4 ring-1 ring-line" data-testid="size-row">
      <div className="flex items-center justify-between gap-2">
        <p className="font-extrabold">
          Size {n}
          {preview ? <span className="ml-2 rounded-full bg-white px-2.5 py-0.5 text-sm font-bold text-blue-600 ring-1 ring-blue-200">{preview}</span> : null}
        </p>
        <button
          type="button"
          onClick={onRemove}
          className="-mr-2 min-h-11 rounded-full px-3 text-sm font-bold text-pink-700 hover:bg-pink-50"
          aria-label={`Remove size ${n}`}
        >
          Remove
        </button>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">Age</legend>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id={`${id}-from`}
            aria-label={`Size ${n}: age from`}
            inputMode="numeric"
            placeholder="3"
            className={numberInput}
            value={size.ageFrom}
            onChange={(e) => onChange({ ageFrom: digits(e.target.value, 2) })}
          />
          <span className="text-sm font-bold text-ink-muted">to</span>
          <input
            aria-label={`Size ${n}: age to (optional)`}
            inputMode="numeric"
            placeholder="4"
            className={numberInput}
            value={size.ageTo}
            onChange={(e) => onChange({ ageTo: digits(e.target.value, 2) })}
          />
          <div role="group" aria-label={`Size ${n}: years or months`} className="flex rounded-xl bg-white p-1 ring-1 ring-line">
            {units.map((u) => (
              <button
                key={u.value}
                type="button"
                aria-pressed={size.unit === u.value}
                onClick={() => onChange({ unit: u.value })}
                className={`min-h-10 rounded-lg px-3 text-sm font-extrabold ${
                  size.unit === u.value ? "bg-blue-600 text-white" : "text-ink"
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
        {size.oldLabel && from === null ? (
          <p className="text-sm text-ink-muted">Shown as “{size.oldLabel}” until you enter an age.</p>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">
          Height in cm <span className="font-normal text-ink-muted">(optional)</span>
        </legend>
        <div className="flex items-center gap-2">
          <input
            aria-label={`Size ${n}: height from, in cm`}
            inputMode="numeric"
            placeholder="98"
            className={numberInput}
            value={size.heightMin}
            onChange={(e) => onChange({ heightMin: digits(e.target.value, 3) })}
          />
          <span className="text-sm font-bold text-ink-muted">to</span>
          <input
            aria-label={`Size ${n}: height to, in cm`}
            inputMode="numeric"
            placeholder="104"
            className={numberInput}
            value={size.heightMax}
            onChange={(e) => onChange({ heightMax: digits(e.target.value, 3) })}
          />
          <span className="text-sm font-bold text-ink-muted">cm</span>
        </div>
      </fieldset>

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold">How many you have</span>
        <Stepper label={`Size ${n}: stock`} value={size.stock} onChange={(stock) => onChange({ stock })} />
      </div>
    </li>
  );
}

/**
 * Which product is open, always in view: photo, name, price and whether
 * customers can see it. Stays at the top while she scrolls.
 */
function Identity({
  photo,
  name,
  price,
  isNew,
  shown,
}: {
  photo: string | null;
  name: string;
  price: string | null;
  isNew: boolean;
  shown: boolean;
}) {
  return (
    <div className="sticky top-2 z-10 flex animate-rise items-center gap-3 rounded-[22px] bg-white/95 p-2.5 shadow-lift ring-2 ring-pink-200 backdrop-blur">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-pink-50">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview URLs (blob:) as well as stored photos
          <img src={photo} alt="" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center px-1 text-center text-xs font-bold text-pink-700">No photo</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-extrabold tracking-wide text-pink-600 uppercase">{isNew ? "Adding" : "Editing"}</p>
        <p className="truncate text-lg leading-tight font-extrabold" data-testid="editing-name">
          {name || (isNew ? "New product" : "No name yet")}
        </p>
        <p className="truncate text-[15px] font-bold tabular-nums text-ink-muted">{price ?? "No price yet"}</p>
      </div>
      {!isNew ? (
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${
            shown ? "bg-blue-600 text-white" : "bg-ink/10 text-ink"
          }`}
        >
          {shown ? "In shop" : "Hidden"}
        </span>
      ) : null}
    </div>
  );
}

function Section({
  step,
  title,
  text,
  children,
}: {
  step?: number;
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
      <div>
        <h2 className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          {step ? (
            <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-pink-600 text-sm text-white">
              {step}
            </span>
          ) : null}
          {title}
        </h2>
        {text ? <p className="mt-0.5 text-sm text-ink-muted">{text}</p> : null}
      </div>
      {children}
    </section>
  );
}
