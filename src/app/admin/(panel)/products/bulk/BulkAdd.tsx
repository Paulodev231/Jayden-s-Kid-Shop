"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createProducts } from "@/app/admin/product-actions";
import { SaveBar } from "@/components/admin/SaveBar";
import { Button, NETWORK_ERROR, Select } from "@/components/admin/ui";
import { usePhotos } from "@/components/admin/usePhotos";
import { MAX_BULK_PRODUCTS } from "@/lib/catalogue";
import { useSafeAction } from "@/lib/use-safe-action";
import { AUDIENCE_CHOICES } from "../shared";

/**
 * "Add many": pick up to 30 photos, one per garment. Each becomes its own
 * hidden product with no name or price yet, to be finished one by one.
 */
export function BulkAdd({ categories }: { categories: { id: string; name: string }[] }) {
  const router = useRouter();
  // The first argument is unused in this mode: each photo gets its own product.
  const photos = usePhotos("bulk", [], { max: MAX_BULK_PRODUCTS, onePerProduct: true });
  const [audience, setAudience] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const create = useSafeAction(createProducts);

  const uploaded = photos.photos.filter((p) => p.status === "uploaded" && p.path);
  const failed = photos.photos.filter((p) => p.status === "failed").length;
  const full = photos.photos.length >= MAX_BULK_PRODUCTS;

  async function onCreate() {
    if (photos.busy) return setStatus({ tone: "info", text: "Wait for the photos to finish uploading." });
    if (!uploaded.length) return setStatus({ tone: "error", text: "Add at least one photo." });
    setStatus(null);
    const result = await create.run({
      audience,
      category_id: categoryId,
      items: uploaded.map((p) => ({
        id: p.productId,
        image: { storage_path: p.path, width: p.width, height: p.height },
      })),
    });
    if (!result) return setStatus({ tone: "error", text: NETWORK_ERROR });
    if (!result.ok) return setStatus({ tone: "error", text: result.error });
    photos.markSaved(uploaded.map((p) => p.path!));
    router.replace(`/admin/products?show=unfinished&added=${result.ids.length}`);
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void onCreate();
      }}
    >
      <section className="flex flex-col gap-2 rounded-[24px] bg-blue-50 p-5 ring-1 ring-blue-200">
        <p className="font-extrabold">One photo = one item</p>
        <p className="text-[15px] text-ink">
          Pick up to {MAX_BULK_PRODUCTS} photos, one for each garment. Each becomes its own item, hidden from the shop
          until you add its name, price and sizes. Extra photos of a garment can be added later, from that item.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Photos</h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            {photos.photos.length
              ? `${photos.photos.length} item${photos.photos.length === 1 ? "" : "s"} · ${uploaded.length} uploaded`
              : "Nothing picked yet."}
          </p>
        </div>

        {photos.photos.length ? (
          <ol className="grid grid-cols-3 gap-2">
            {photos.photos.map((p, i) => (
              <li
                key={p.key}
                className={`relative aspect-square overflow-hidden rounded-2xl ring-1 ${
                  p.status === "failed" ? "bg-pink-50 ring-pink-300" : "bg-surface ring-line"
                }`}
              >
                {p.preview ? (
                  // Local preview of the compressed photo (blob: URL).
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.preview} alt="" className="size-full object-cover" decoding="async" />
                ) : (
                  <span className="grid size-full place-items-center">
                    <span className="size-6 animate-spin rounded-full border-3 border-blue-100 border-t-blue-500" />
                  </span>
                )}
                <span className="absolute top-1.5 left-1.5 grid size-7 place-items-center rounded-full bg-white/90 text-sm font-extrabold text-ink shadow">
                  {i + 1}
                </span>
                <button
                  type="button"
                  aria-label={`Remove item ${i + 1}`}
                  title={`Remove item ${i + 1}`}
                  onClick={() => photos.remove(p.key)}
                  className="absolute top-0 right-0 grid size-11 place-items-center"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-white/90 text-pink-700 shadow">
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </span>
                </button>
                {p.status === "failed" ? (
                  <button
                    type="button"
                    onClick={() => photos.retry(p.key)}
                    className="absolute inset-x-1.5 bottom-1.5 min-h-9 rounded-xl bg-pink-600 text-sm font-extrabold text-white"
                    title={p.error ?? undefined}
                  >
                    Retry
                  </button>
                ) : p.status === "uploaded" ? (
                  <span className="absolute right-1.5 bottom-1.5 grid size-7 place-items-center rounded-full bg-blue-600 text-sm font-black text-white shadow" aria-label="Uploaded">
                    ✓
                  </span>
                ) : (
                  <span className="absolute inset-x-1.5 bottom-1.5 h-2 overflow-hidden rounded-full bg-white/80" aria-label="Uploading">
                    <span
                      className="block h-full rounded-full bg-blue-500 transition-[width]"
                      style={{ width: `${Math.max(6, p.progress * 100)}%` }}
                    />
                  </span>
                )}
              </li>
            ))}
          </ol>
        ) : null}

        {failed ? (
          <p className="text-sm font-bold text-pink-700" role="alert">
            {failed} photo{failed === 1 ? "" : "s"} didn&apos;t upload. Tap Retry, or remove {failed === 1 ? "it" : "them"}.
          </p>
        ) : null}

        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const files = e.target.files;
            if (files?.length) {
              setStatus(null);
              const skipped = photos.add(files);
              setNote(skipped ? `${skipped} left out: ${MAX_BULK_PRODUCTS} at a time is the limit.` : null);
            }
            e.target.value = "";
          }}
        />
        <Button variant={photos.photos.length ? "secondary" : "primary"} disabled={full} onClick={() => input.current?.click()}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
          {full ? `${MAX_BULK_PRODUCTS} photos (the limit)` : photos.photos.length ? "Add more photos" : "Pick photos"}
        </Button>
        {note ? <p className="text-sm text-ink-muted">{note}</p> : null}
      </section>

      <section className="flex flex-col gap-4 rounded-[24px] bg-white p-5 shadow-soft ring-1 ring-line">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">For all of them (optional)</h2>
          <p className="mt-0.5 text-sm text-ink-muted">Saves time if they are all for girls, say. You can change any one later.</p>
        </div>
        <div role="group" aria-label="Who they are for" className="grid grid-cols-2 gap-2">
          {AUDIENCE_CHOICES.map((a) => (
            <button
              key={a.value}
              type="button"
              aria-pressed={audience === a.value}
              onClick={() => setAudience(a.value)}
              className={`min-h-13 rounded-2xl px-3 text-base font-extrabold ring-1 transition-colors ${
                audience === a.value ? a.active : "bg-white text-ink ring-line"
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
        <Select id="bulk-category" label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">No category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </section>

      <SaveBar
        dirty={photos.photos.length > 0}
        pending={create.pending}
        status={
          status ??
          (photos.busy
            ? { tone: "info", text: "Photos uploading…" }
            : uploaded.length
              ? { tone: "info", text: "Ready." }
              : null)
        }
        label={uploaded.length ? `Create ${uploaded.length} item${uploaded.length === 1 ? "" : "s"}` : "Create"}
        disabled={photos.busy || !uploaded.length}
        onSave={onCreate}
      />
    </form>
  );
}
