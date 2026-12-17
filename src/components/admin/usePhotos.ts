"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PRODUCT_IMAGES_BUCKET, productImageUrl } from "@/lib/catalogue";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";
import { CompressError, compressImage } from "@/lib/image-compress";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Product photos in the editor: compress in the browser, upload, reorder.
 *
 * Every photo moves on its own: one failure never touches the others, and a
 * failed one keeps its compressed copy so "Retry" doesn't redo the work.
 * One photo is compressed at a time (memory on older phones); two upload at
 * once (keeps the connection busy without starving it).
 */

export const MAX_PHOTOS = 12;
const UPLOADS_AT_ONCE = 2;

export type PhotoStatus =
  | "saved" // already part of the product
  | "waiting" // picked, not compressed yet
  | "compressing"
  | "ready" // compressed, waiting for a free upload slot
  | "uploading"
  | "uploaded" // in storage; becomes part of the product when she taps Save
  | "failed";

export type Photo = {
  key: string;
  status: PhotoStatus;
  path: string | null;
  width: number | null;
  height: number | null;
  preview: string | null;
  progress: number;
  error: string | null;
  failedAt: "compress" | "upload" | null;
  file: File | null;
  blob: Blob | null;
  /** Uploaded in this visit, so not yet referenced by the product. */
  isNew: boolean;
  /** The product this photo belongs to (its storage folder). */
  productId: string;
};

export type StoredPhoto = { storage_path: string; width: number | null; height: number | null };

export function photoFromStored(p: StoredPhoto, isNew = false): Photo {
  return {
    productId: p.storage_path.split("/")[1] ?? "",
    key: p.storage_path,
    status: isNew ? "uploaded" : "saved",
    path: p.storage_path,
    width: p.width,
    height: p.height,
    preview: productImageUrl(p.storage_path),
    progress: 1,
    error: null,
    failedAt: null,
    file: null,
    blob: null,
    isNew,
  };
}

class UploadError extends Error {}

/**
 * `onePerProduct`: "Add many" mode. Every photo picked starts its own new
 * product (own id, own folder) instead of joining `productId`.
 */
export function usePhotos(
  productId: string,
  initial: StoredPhoto[],
  { max = MAX_PHOTOS, onePerProduct = false }: { max?: number; onePerProduct?: boolean } = {},
) {
  const [photos, setPhotos] = useState<Photo[]>(() => initial.map((p) => photoFromStored(p)));
  const started = useRef(new Set<string>());
  const requests = useRef(new Map<string, XMLHttpRequest>());
  const objectUrls = useRef(new Set<string>());
  const current = useRef(photos);
  useEffect(() => {
    current.current = photos;
  }, [photos]);

  const update = useCallback((key: string, patch: Partial<Photo>) => {
    setPhotos((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  }, []);

  // ------------------------------------------------------------ the queue
  useEffect(() => {
    const compressing = photos.some((p) => p.status === "compressing");
    const next = !compressing && photos.find((p) => p.status === "waiting");
    if (next && next.file) {
      const job = `${next.key}:compress`;
      if (!started.current.has(job)) {
        started.current.add(job);
        update(next.key, { status: "compressing", error: null, failedAt: null });
        const { key, file, productId: folder } = next;
        compressImage(file)
          .then((out) => {
            const preview = URL.createObjectURL(out.blob);
            objectUrls.current.add(preview);
            update(key, {
              status: "ready",
              blob: out.blob,
              file: null, // the original can be several MB: let it go
              width: out.width,
              height: out.height,
              preview,
              path: `products/${folder}/${crypto.randomUUID()}.${out.ext}`,
            });
          })
          .catch((error: unknown) => {
            update(key, {
              status: "failed",
              failedAt: "compress",
              error:
                error instanceof CompressError ? error.message : "This photo couldn't be prepared. Tap Retry.",
            });
          })
          .finally(() => started.current.delete(job));
      }
    }

    const uploading = photos.filter((p) => p.status === "uploading").length;
    const ready = photos.filter((p) => p.status === "ready").slice(0, Math.max(0, UPLOADS_AT_ONCE - uploading));
    for (const photo of ready) {
      const { key, path, blob } = photo;
      if (!path || !blob) continue;
      const job = `${key}:upload`;
      if (started.current.has(job)) continue;
      started.current.add(job);
      update(key, { status: "uploading", progress: 0, error: null, failedAt: null });
      upload(path, blob, (progress) => update(key, { progress }), (xhr) => requests.current.set(key, xhr))
        .then(() => update(key, { status: "uploaded", progress: 1 }))
        .catch((error: unknown) => {
          update(key, {
            status: "failed",
            failedAt: "upload",
            error: error instanceof UploadError ? error.message : "Upload failed. Tap Retry.",
          });
        })
        .finally(() => {
          started.current.delete(job);
          requests.current.delete(key);
        });
    }
  }, [photos, update]);

  // Free preview memory when leaving the page.
  useEffect(() => {
    const urls = objectUrls.current;
    const xhrs = requests.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      xhrs.forEach((x) => x.abort());
    };
  }, []);

  const busy = photos.some((p) =>
    ["waiting", "compressing", "ready", "uploading"].includes(p.status),
  );

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  // ------------------------------------------------------------ actions

  /** Adds picked files. Returns how many were left out over the limit. */
  const add = useCallback((files: FileList | File[]) => {
    const picked = Array.from(files);
    const room = Math.max(0, max - current.current.length);
    const added: Photo[] = picked.slice(0, room).map((file) => ({
      key: crypto.randomUUID(),
      status: "waiting",
      path: null,
      width: null,
      height: null,
      preview: null,
      progress: 0,
      error: null,
      failedAt: null,
      file,
      blob: null,
      isNew: true,
      productId: onePerProduct ? crypto.randomUUID() : productId,
    }));
    current.current = [...current.current, ...added];
    setPhotos((list) => [...list, ...added]);
    return picked.length - added.length;
  }, [max, onePerProduct, productId]);

  const retry = useCallback((key: string) => {
    setPhotos((list) =>
      list.map((p) => {
        if (p.key !== key || p.status !== "failed") return p;
        return p.failedAt === "compress"
          ? { ...p, status: "waiting", error: null }
          : { ...p, status: "ready", error: null, progress: 0 };
      }),
    );
  }, []);

  const remove = useCallback((key: string) => {
    const photo = current.current.find((p) => p.key === key);
    if (!photo) return;
    requests.current.get(key)?.abort();
    if (photo.preview && objectUrls.current.has(photo.preview)) {
      URL.revokeObjectURL(photo.preview);
      objectUrls.current.delete(photo.preview);
    }
    // Uploaded this visit and never saved: nothing points at the file, so
    // tidy it away now. Saved photos are deleted when she taps Save.
    if (photo.isNew && photo.status === "uploaded" && photo.path) {
      void getBrowserSupabase().storage.from(PRODUCT_IMAGES_BUCKET).remove([photo.path]);
    }
    current.current = current.current.filter((p) => p.key !== key);
    setPhotos((list) => list.filter((p) => p.key !== key));
  }, []);

  const move = useCallback((index: number, direction: -1 | 1) => {
    setPhotos((list) => {
      const target = index + direction;
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const makeMain = useCallback((key: string) => {
    setPhotos((list) => {
      const photo = list.find((p) => p.key === key);
      return photo ? [photo, ...list.filter((p) => p.key !== key)] : list;
    });
  }, []);

  /** After a successful save: what was uploaded is now part of the product. */
  const markSaved = useCallback((paths: string[]) => {
    const set = new Set(paths);
    setPhotos((list) =>
      list.map((p) => (p.path && set.has(p.path) ? { ...p, status: "saved", isNew: false } : p)),
    );
  }, []);

  /** Replaces everything (restoring a draft). */
  const replace = useCallback((stored: StoredPhoto[], newPaths: Set<string>) => {
    setPhotos(stored.map((p) => photoFromStored(p, newPaths.has(p.storage_path))));
  }, []);

  return { photos, busy, add, retry, remove, move, makeMain, markSaved, replace };
}

/** Photos that can be saved with the product, in display order. */
export function savablePhotos(photos: Photo[]): StoredPhoto[] {
  return photos
    .filter((p) => (p.status === "saved" || p.status === "uploaded") && p.path)
    .map((p) => ({ storage_path: p.path!, width: p.width, height: p.height }));
}

// ---------------------------------------------------------------- upload

/**
 * XMLHttpRequest rather than fetch: fetch can't report upload progress, and
 * on a slow connection a progress bar is what stops her giving up.
 */
async function upload(
  path: string,
  blob: Blob,
  onProgress: (fraction: number) => void,
  onStart: (xhr: XMLHttpRequest) => void,
): Promise<void> {
  const { data } = await getBrowserSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new UploadError("You've been signed out. Sign in again, then tap Retry.");

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${supabaseUrl()}/storage/v1/object/${PRODUCT_IMAGES_BUCKET}/${path}`);
    xhr.setRequestHeader("authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", supabaseAnonKey());
    xhr.setRequestHeader("content-type", blob.type);
    // Paths are never reused, so browsers and the CDN may keep them for a year.
    xhr.setRequestHeader("cache-control", "max-age=31536000");
    // A retry after a lost response may find the file already there: fine.
    xhr.setRequestHeader("x-upsert", "true");
    xhr.timeout = 180_000;

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(0.99, e.loaded / e.total));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      if (xhr.status === 401 || xhr.status === 403) {
        return reject(new UploadError("You've been signed out or aren't allowed to upload. Sign in again, then tap Retry."));
      }
      if (xhr.status === 413) return reject(new UploadError("This photo is too large to upload."));
      reject(new UploadError(`Upload failed (error ${xhr.status}). Tap Retry.`));
    };
    xhr.onerror = () => reject(new UploadError("No connection. Tap Retry when you have signal."));
    xhr.ontimeout = () => reject(new UploadError("The connection is too slow right now. Tap Retry."));
    xhr.onabort = () => reject(new UploadError("Upload stopped."));
    onStart(xhr);
    xhr.send(blob);
  });
}
