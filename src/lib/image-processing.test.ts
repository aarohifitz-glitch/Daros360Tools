import { describe, expect, it } from "vitest";
import {
  detectImageMime,
  fitWithinBounds,
  getCoverCrop,
  getRotatedDimensions,
  validateCropRect,
} from "./image-processing";

describe("image processing helpers", () => {
  it("detects supported image types from their file signatures", () => {
    expect(detectImageMime(new Uint8Array([0xff, 0xd8, 0xff, 0x00]))).toBe(
      "image/jpeg",
    );
    expect(
      detectImageMime(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
    expect(
      detectImageMime(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
        ]),
      ),
    ).toBe("image/webp");
    expect(detectImageMime(new Uint8Array([0, 1, 2]))).toBeUndefined();
  });

  it("makes a centered aspect-ratio crop and can move its focus", () => {
    expect(getCoverCrop(1600, 900, 1)).toEqual({
      x: 350,
      y: 0,
      width: 900,
      height: 900,
    });
    expect(getCoverCrop(1600, 900, 1, 0, 0).x).toBe(0);
    expect(() =>
      validateCropRect(100, 100, { x: 90, y: 0, width: 20, height: 10 }),
    ).toThrow(/inside the image bounds/);
  });

  it("fits dimensions without stretching and includes the full rotated canvas", () => {
    expect(fitWithinBounds(1600, 900, 800, 800)).toEqual({
      width: 800,
      height: 450,
    });
    expect(getRotatedDimensions(100, 50, 90)).toEqual({
      width: 50,
      height: 100,
    });
  });
});
