"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Button, IconButton, MoveButtons } from "./ui";
import { MAX_PHOTOS, type Photo } from "./usePhotos";

type Props = {
  photos: Photo[];
  onAdd: (files: FileList) => number;
  onRetry: (key: string) => void;
  onRemove: (key: string) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onMakeMain: (key: string) => void;
};

const STATUS: Record<Photo["status"], string> = {
  saved: "",
  waiting: "Waiting…",
  compressing: "Making it smaller…",
  ready: "Waiting to upload…",
  uploading: "Uploading",
  uploaded: "Uploaded. Tap Save to keep it.",
  failed: "",
};

/**
 * Photos as a vertical list: big targets, arrows to reorder, the first one is
 * the main photo customers see in the shop.
 */
export function PhotoList({ photos, onAdd, onRetry, onRemove, onMove, onMakeMain }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="flex flex-col gap-3">
      {photos.length ? (
        <ol className="flex flex-col gap-2">
          {photos.map((photo, index) => (
            <li
              key={photo.key}
              className={`flex flex-col gap-2 rounded-2xl p-2 ring-1 ${
                photo.status === "failed" ? "bg-pink-50 ring-pink-200" : "bg-surface ring-line"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-line">
                  {photo.preview?.startsWith("blob:") ? (
                    // Just-compressed photo still on the phone: nothing to optimise.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.preview} alt="" className="size-full object-cover" decoding="async" />
                  ) : photo.preview ? (
                    // Stored photo: a small thumbnail instead of the full 1600px file.
                    <Image src={photo.preview} alt="" fill sizes="80px" className="object-cover" />
                  ) : (
                    <span className="grid size-full place-items-center">
                      <span className="size-6 animate-spin rounded-full border-3 border-blue-100 border-t-blue-500" />
                    </span>
                  )}
                  {index === 0 ? (
                    <span className="absolute inset-x-0 bottom-0 bg-pink-500 py-0.5 text-center text-[11px] font-extrabold text-white">
                      Main
                    </span>
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{index === 0 ? "Main photo" : `Photo ${index + 1}`}</p>
                  {photo.status === "failed" ? (
                    <p className="text-sm font-semibold text-pink-700" role="alert">
                      {photo.error}
                    </p>
                  ) : STATUS[photo.status] ? (
                    <p className="text-sm text-ink-muted" aria-live="polite">
                      {STATUS[photo.status]}
                      {photo.status === "uploading" ? ` ${Math.round(photo.progress * 100)}%` : ""}
                    </p>
                  ) : null}
                  {photo.status === "uploading" ? (
                    <div
                      className="mt-1.5 h-2 overflow-hidden rounded-full bg-blue-100"
                      role="progressbar"
                      aria-label="Upload progress"
                      aria-valuenow={Math.round(photo.progress * 100)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-blue-500 transition-[width]"
                        style={{ width: `${Math.max(4, photo.progress * 100)}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {photo.status === "failed" ? (
                  <Button variant="secondary" className="min-h-11" onClick={() => onRetry(photo.key)}>
                    Retry
                  </Button>
                ) : index > 0 ? (
                  <Button variant="ghost" className="px-3" onClick={() => onMakeMain(photo.key)}>
                    Make main
                  </Button>
                ) : null}
                <span className="flex-1" />
                <MoveButtons
                  name={`photo ${index + 1}`}
                  isFirst={index === 0}
                  isLast={index === photos.length - 1}
                  onUp={() => onMove(index, -1)}
                  onDown={() => onMove(index, 1)}
                />
                <IconButton
                  label={`Remove photo ${index + 1}`}
                  className="text-pink-700 ring-pink-200"
                  onClick={() => onRemove(photo.key)}
                >
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                  </svg>
                </IconButton>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-2xl bg-pink-50 px-4 py-6 text-center text-[15px] text-ink-muted">
          No photos yet. Good light and a plain background sell clothes.
        </p>
      )}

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
            const skipped = onAdd(files);
            setNote(skipped ? `${skipped} photo${skipped === 1 ? " was" : "s were"} left out: ${MAX_PHOTOS} is the limit.` : null);
          }
          e.target.value = "";
        }}
      />
      <Button variant="secondary" disabled={full} onClick={() => input.current?.click()}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        {full ? `${MAX_PHOTOS} photos (the limit)` : photos.length ? "Add more photos" : "Add photos"}
      </Button>
      {note ? <p className="text-sm text-ink-muted">{note}</p> : null}
    </div>
  );
}
