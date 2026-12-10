/**
 * Photo search input, in the browser: check the file, then re-encode it as a JPEG of at
 * most 1600 px on the long side (smaller upload, no EXIF/location data, same hash for the
 * same picture).
 */

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 1600;
const JPEG_QUALITY = 0.86;

export type ImageErrorCode = "type" | "size" | "decode";

export class ImageError extends Error {
  constructor(readonly code: ImageErrorCode) {
    super(code);
    this.name = "ImageError";
  }
}

/** Throws an ImageError when the file isn't a JPEG/PNG/WebP of at most 10 MB. */
export function checkImageFile(file: { type: string; size: number }): void {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageError("type");
  }
  if (file.size > MAX_IMAGE_BYTES) throw new ImageError("size");
}

/** Target size that fits `max` on the long side, never upscaling. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    // Respect the camera's EXIF orientation (phones store portraits rotated).
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageError("decode");
  }
}

function draw(bitmap: ImageBitmap, max: number): HTMLCanvasElement {
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new ImageError("decode");
  // White under transparent PNG/WebP areas (JPEG has no alpha).
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

/** Checks, decodes and re-encodes a picked or pasted photo as a JPEG ≤ 1600 px. */
export async function prepareSearchImage(file: File | Blob): Promise<Blob> {
  checkImageFile(file);
  const bitmap = await decode(file);
  try {
    const canvas = draw(bitmap, MAX_IMAGE_SIDE);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob) throw new ImageError("decode");
    return blob;
  } finally {
    bitmap.close();
  }
}

/** A small JPEG data URL (demo mode keeps the search photo in sessionStorage with it). */
export async function thumbnailDataUrl(file: Blob, max = 320): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    try {
      return draw(bitmap, max).toDataURL("image/jpeg", 0.8);
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}
