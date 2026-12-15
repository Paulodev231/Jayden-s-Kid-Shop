/**
 * Shrinks a phone photo in the browser before it is uploaded, so the owner
 * isn't pushing 5 MB files over mobile data and customers download small ones.
 *
 * Target: longest side 1600px, WebP (JPEG where the browser can't make WebP),
 * at most ~250 KB. No library: canvas does the work.
 */

export type CompressedImage = {
  blob: Blob;
  width: number;
  height: number;
  ext: "webp" | "jpg";
};

export class CompressError extends Error {}

const MAX_BYTES = 250 * 1024;
const QUALITIES = [0.82, 0.74, 0.66, 0.58];
const EDGES = [1600, 1280];

export async function compressImage(file: File): Promise<CompressedImage> {
  if (file.type && !file.type.startsWith("image/")) {
    throw new CompressError("This file isn't a photo.");
  }
  const source = await decode(file);
  try {
    let best: CompressedImage | null = null;
    for (const edge of EDGES) {
      const canvas = drawScaled(source, edge);
      try {
        for (const quality of QUALITIES) {
          const out = await encode(canvas, quality);
          if (!best || out.blob.size < best.blob.size) best = out;
          if (out.blob.size <= MAX_BYTES) return out;
        }
      } finally {
        release(canvas);
      }
    }
    // Very detailed photo: keep the smallest attempt. The bucket allows 2 MB.
    if (best) return best;
    throw new CompressError("This photo couldn't be prepared.");
  } finally {
    source.close();
  }
}

// ---------------------------------------------------------------- decode

type Decoded = { image: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: File): Promise<Decoded> {
  // createImageBitmap decodes off the main thread and applies the phone's
  // rotation (EXIF). Older browsers reject the option: fall back to <img>,
  // which applies EXIF rotation itself in current Android and iOS browsers.
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // fall through
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new CompressError("This photo format can't be read. Try a JPEG, or take a screenshot of it.");
  }
  return {
    image: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    close: () => URL.revokeObjectURL(url),
  };
}

// ---------------------------------------------------------------- resize

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new CompressError("This phone ran out of memory. Close other apps and retry.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/**
 * Halves the size in steps before the final resize: one big jump makes
 * fabric textures shimmer and edges jagged on some browsers.
 */
function drawScaled(source: Decoded, maxEdge: number): HTMLCanvasElement {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  const targetW = Math.max(1, Math.round(source.width * scale));
  const targetH = Math.max(1, Math.round(source.height * scale));

  let current: CanvasImageSource = source.image;
  let w = source.width;
  let h = source.height;
  let previous: HTMLCanvasElement | null = null;

  while (w / 2 >= targetW * 1.5) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const step = makeCanvas(w, h);
    step.ctx.drawImage(current, 0, 0, w, h);
    if (previous) release(previous);
    previous = step.canvas;
    current = step.canvas;
  }

  const out = makeCanvas(targetW, targetH);
  // White behind transparent PNGs, otherwise JPEG turns them black.
  out.ctx.fillStyle = "#ffffff";
  out.ctx.fillRect(0, 0, targetW, targetH);
  out.ctx.drawImage(current, 0, 0, targetW, targetH);
  if (previous) release(previous);
  return out.canvas;
}

/** Frees canvas memory straight away; matters on 2 GB Android phones. */
function release(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

// ---------------------------------------------------------------- encode

let webpSupported: boolean | null = null;

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new CompressError("This photo couldn't be prepared."))),
      type,
      quality,
    ),
  );
}

async function encode(canvas: HTMLCanvasElement, quality: number): Promise<CompressedImage> {
  const size = { width: canvas.width, height: canvas.height };
  if (webpSupported !== false) {
    const blob = await toBlob(canvas, "image/webp", quality);
    // Browsers that can't make WebP silently return a PNG instead.
    webpSupported = blob.type === "image/webp";
    if (webpSupported) return { blob, ext: "webp", ...size };
  }
  const blob = await toBlob(canvas, "image/jpeg", quality);
  return { blob: new Blob([blob], { type: "image/jpeg" }), ext: "jpg", ...size };
}
