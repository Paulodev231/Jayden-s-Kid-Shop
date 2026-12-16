"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { fill } from "@/i18n/format";
import { productImageUrl } from "@/lib/catalogue";

/**
 * Swipe between photos (native scroll snapping: smooth on old phones, no
 * library), with dots and, on wider screens, thumbnails.
 */
export function Gallery({
  images,
  name,
  photoOf,
  noPhoto,
}: {
  images: { path: string; width: number | null; height: number | null }[];
  name: string;
  photoOf: string;
  noPhoto: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (!images.length) {
    return (
      <div className="grid aspect-[4/5] place-items-center rounded-[32px] bg-gradient-to-b from-pink-50 to-blue-50 text-lg font-bold text-pink-600">
        {noPhoto}
      </div>
    );
  }

  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-[32px] bg-gradient-to-b from-pink-50 to-blue-50 shadow-[0_0_0_1px_rgb(27_32_48/0.05),0_24px_50px_-30px_rgb(27_32_48/0.45)] [scrollbar-width:none]"
          aria-roledescription="carousel"
        >
          {images.map((img, i) => (
            <div
              key={img.path}
              className="relative aspect-[4/5] w-full shrink-0 snap-center"
              aria-label={fill(photoOf, { n: i + 1, total: images.length })}
              role="group"
            >
              <Image
                src={productImageUrl(img.path)}
                alt={i === 0 ? name : ""}
                fill
                preload={i === 0}
                sizes="(min-width: 1024px) 560px, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {images.length > 1 ? (
          <div className="glass absolute bottom-3 left-1/2 flex -translate-x-1/2 justify-center rounded-full px-1.5">
            {images.map((img, i) => (
              <button
                key={img.path}
                type="button"
                aria-label={fill(photoOf, { n: i + 1, total: images.length })}
                aria-current={i === index}
                onClick={() => go(i)}
                className="grid size-7 place-items-center"
              >
                <span
                  className={`block h-2 rounded-full transition-all ${i === index ? "w-5 bg-pink-500" : "w-2 bg-ink/25"}`}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="hidden gap-2 sm:flex">
          {images.map((img, i) => (
            <button
              key={img.path}
              type="button"
              onClick={() => go(i)}
              aria-label={fill(photoOf, { n: i + 1, total: images.length })}
              className={`relative aspect-square w-18 overflow-hidden rounded-2xl ring-2 ring-offset-2 ring-offset-ground transition-opacity ${i === index ? "ring-pink-500" : "opacity-70 ring-transparent hover:opacity-100"}`}
            >
              <Image src={productImageUrl(img.path)} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
