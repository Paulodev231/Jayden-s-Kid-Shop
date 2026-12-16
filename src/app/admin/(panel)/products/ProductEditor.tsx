"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { deleteProduct, saveProduct } from "@/app/admin/product-actions";
import { Field } from "@/components/admin/Field";
import { MoneyField } from "@/components/admin/MoneyField";
import { PhotoList } from "@/components/admin/PhotoList";
import { SaveBar } from "@/components/admin/SaveBar";
import { Button, ErrorNote, NETWORK_ERROR, Select, Sheet, Stepper, TextArea, Toggle } from "@/components/admin/ui";
import { type StoredPhoto, savablePhotos, usePhotos } from "@/components/admin/usePhotos";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/catalogue";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { useSafeAction } from "@/lib/use-safe-action";

export type EditorOptions = {
  categories: { id: string; name: string }[];
  sizeGroups: { id: string; name: string; options: { id: string; label: string }[] }[];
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
  size_group_id: string;
  price: number;
  badge: string | null;
  is_active: boolean;
  stock: Record<string, number>;
  images: StoredPhoto[];
};

type Form = {
  name_fr: string;
  name_en: string;
  price: string;
  category_id: string;
  size_group_id: string;
  badge: string;
  is_active: boolean;
  description_fr: string;
  description_en: string;
  fabric_fr: string;
  fabric_en: string;
  care_fr: string;
  care_en: string;
  stock: Record<string, number>;
};

type TextKey = Exclude<keyof Form, "is_active" | "stock">;

type Draft = {
  v: 1;
  id: string;
  at: number;
  form: Form;
  originals: Record<string, number>;
  photos: StoredPhoto[];
  newPaths: string[];
};

function toForm(product: EditorProduct | null, options: EditorOptions): Form {
  return {
    name_fr: product?.name_fr ?? "",
    name_en: product?.name_en ?? "",
    price: product ? String(product.price) : "",
    category_id: product?.category_id ?? "",
    size_group_id: product?.size_group_id ?? options.sizeGroups[0]?.id ?? "",
    badge: product?.badge ?? "",
    is_active: product?.is_active ?? false,
    description_fr: product?.description_fr ?? "",
    description_en: product?.description_en ?? "",
    fabric_fr: product?.fabric_fr ?? "",
    fabric_en: product?.fabric_en ?? "",
    care_fr: product?.care_fr ?? "",
    care_en: product?.care_en ?? "",
    stock: product?.stock ?? {},
  };
}

const draftKey = (isNew: boolean, id: string) => `jks:product-draft:${isNew ? "new" : id}`;

function readDraft(key: string): Draft | null {
  try {
    const raw = localStorage.getItem(key);
    const draft = raw ? (JSON.parse(raw) as Draft) : null;
    return draft?.v === 1 ? draft : null;
  } catch {
    return null;
  }
}

export function ProductEditor({
  id: initialId,
  product,
  options,
}: {
  id: string;
  product: EditorProduct | null;
  options: EditorOptions;
}) {
  const router = useRouter();
  const isNew = product === null;
  const [id, setId] = useState(initialId);
  const [saved, setSaved] = useState(() => toForm(product, options));
  const [form, setForm] = useState(saved);
  // Stock as last read from the database. Saving sends the change against
  // this, so a sale made while she was editing isn't overwritten.
  const [originals, setOriginals] = useState<Record<string, number>>(product?.stock ?? {});
  const [savedPhotos, setSavedPhotos] = useState<StoredPhoto[]>(product?.images ?? []);
  const photos = usePhotos(id, product?.images ?? []);
  const [status, setStatus] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [offer, setOffer] = useState<Draft | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useSafeAction(saveProduct);
  const remove = useSafeAction(deleteProduct);

  const group = options.sizeGroups.find((g) => g.id === form.size_group_id);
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
          v: 1,
          id,
          at: Date.now(),
          form,
          originals,
          photos: photosToSave,
          newPaths: photos.photos.filter((p) => p.isNew && p.status === "uploaded").map((p) => p.path!),
        };
        localStorage.setItem(key, JSON.stringify(draft));
      } catch {
        // Storage full or private mode: the form still works, just no draft.
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [dirty, form, originals, photosToSave, photos.photos, id, key, offer]);

  function restoreDraft(draft: Draft) {
    setId(draft.id);
    setForm(draft.form);
    setOriginals(draft.originals);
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
  async function onSave() {
    if (photos.busy) {
      setStatus({ tone: "info", text: "Wait for the photos to finish uploading." });
      return;
    }
    setStatus(null);
    const sentPhotos = photosToSave;
    const result = await save.run({
      id,
      ...form,
      stock: (group?.options ?? []).map((o) => ({
        size_option_id: o.id,
        stock: form.stock[o.id] ?? 0,
        original: originals[o.id] ?? 0,
      })),
      images: sentPhotos,
    });
    if (!result) return setStatus({ tone: "error", text: NETWORK_ERROR });
    if (!result.ok) return setStatus({ tone: "error", text: result.error });

    localStorage.removeItem(key);
    if (isNew) {
      router.replace(`/admin/products/${result.id}`);
      return;
    }
    const nextForm = { ...form, stock: { ...form.stock, ...result.stock } };
    setOriginals(result.stock);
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
  }

  async function onDelete() {
    const result = await remove.run(id);
    if (!result) return setStatus({ tone: "error", text: NETWORK_ERROR });
    if (!result.ok) return setStatus({ tone: "error", text: result.error });
    localStorage.removeItem(key);
    router.replace("/admin/products");
  }

  const stockTotal = (group?.options ?? []).reduce((sum, o) => sum + (form.stock[o.id] ?? 0), 0);
  const droppedStock =
    !isNew && product && product.size_group_id !== form.size_group_id
      ? Object.values(product.stock).reduce((a, b) => a + b, 0)
      : 0;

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

      <Section title="Photos" text="The first photo is the one shown in the shop list.">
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

      <Section title="Details">
        <Field id="name-fr" label="Name in French" placeholder="Robe à fleurs" {...text("name_fr")} />
        <Field id="name-en" label="Name in English" placeholder="Flower dress" {...text("name_en")} />
        <MoneyField id="price" label="Price" value={form.price} onChange={(digits) => set("price", digits)} />
        <Select id="category" label="Category" {...text("category_id")}>
          <option value="">No category</option>
          {options.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select id="badge" label="Label on the photo" {...text("badge")}>
          <option value="">None</option>
          <option value="new">New</option>
          <option value="bestseller">Bestseller</option>
        </Select>
      </Section>

      <Section
        title="Sizes and stock"
        text={group ? `${stockTotal} in stock in total. Sizes with 0 show as sold out.` : undefined}
      >
        {options.sizeGroups.length ? (
          <>
            <Select
              id="size-group"
              label="Size group"
              hint={
                droppedStock
                  ? `Changing the group removes the stock entered for the old sizes (${droppedStock}).`
                  : "The size guide measurements (height, chest, waist) are set once per size in the Sizes tab."
              }
              {...text("size_group_id")}
            >
              {options.sizeGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
            {group?.options.length ? (
              <ul className="flex flex-col divide-y divide-line">
                {group.options.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="font-bold">{o.label}</span>
                    <Stepper
                      label={`Stock for ${o.label}`}
                      value={form.stock[o.id] ?? 0}
                      onChange={(n) => set("stock", { ...form.stock, [o.id]: n })}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[15px] text-ink-muted">This size group has no sizes yet. Add them in Sizes.</p>
            )}
          </>
        ) : (
          <p className="text-[15px] text-ink-muted">Add a size group in Sizes first.</p>
        )}
      </Section>

      <Section title="Description" text="Optional, but it helps customers decide. Fill in both languages if you can.">
        <TextArea id="desc-fr" label="Description in French" rows={4} {...text("description_fr")} />
        <TextArea id="desc-en" label="Description in English" rows={4} {...text("description_en")} />
        <Field id="fabric-fr" label="Fabric in French" placeholder="100 % coton" {...text("fabric_fr")} />
        <Field id="fabric-en" label="Fabric in English" placeholder="100% cotton" {...text("fabric_en")} />
        <Field id="care-fr" label="Care in French" placeholder="Lavage à 30 °C" {...text("care_fr")} />
        <Field id="care-en" label="Care in English" placeholder="Wash at 30 °C" {...text("care_en")} />
      </Section>

      <Section title="In the shop">
        <Toggle
          label={form.is_active ? "Shown in the shop" : "Hidden from the shop"}
          checked={form.is_active}
          onChange={(next) => set("is_active", next)}
        />
        <p className="-mt-2 text-sm text-ink-muted">
          {form.is_active
            ? "Customers can see and order it."
            : "Only you can see it. Switch it on when the photos and stock are ready."}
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

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        {text ? <p className="mt-0.5 text-sm text-ink-muted">{text}</p> : null}
      </div>
      {children}
    </section>
  );
}
