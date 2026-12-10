import { describe, expect, it } from "vitest";
import { checkImageFile, fitWithin, ImageError, MAX_IMAGE_BYTES } from "./image";

describe("checkImageFile", () => {
  it("accepts JPEG, PNG and WebP up to 10 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(() => checkImageFile({ type, size: MAX_IMAGE_BYTES })).not.toThrow();
    }
  });

  it("rejects other types and larger files with a code", () => {
    const code = (file: { type: string; size: number }) => {
      try {
        checkImageFile(file);
        return null;
      } catch (error) {
        return error instanceof ImageError ? error.code : "other";
      }
    };
    expect(code({ type: "image/gif", size: 10 })).toBe("type");
    expect(code({ type: "image/heic", size: 10 })).toBe("type");
    expect(code({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toBe("size");
  });
});

describe("fitWithin", () => {
  it("scales the long side down to the limit and keeps the ratio", () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1080, 1920, 1600)).toEqual({ width: 900, height: 1600 });
  });

  it("never upscales", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});
