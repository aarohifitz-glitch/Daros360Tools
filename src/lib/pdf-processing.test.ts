import { describe, expect, it } from "vitest";
import {
  getPdfErrorMessage,
  hasJpegSignature,
  hasPdfSignature,
  parsePageSelection,
} from "./pdf-processing";

describe("PDF processing helpers", () => {
  it("recognizes PDF and JPEG file signatures", () => {
    expect(
      hasPdfSignature(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])),
    ).toBe(true);
    expect(
      hasPdfSignature(new Uint8Array([0x00, 0x50, 0x44, 0x46, 0x2d])),
    ).toBe(false);
    expect(hasJpegSignature(new Uint8Array([0xff, 0xd8, 0xff, 0x00]))).toBe(
      true,
    );
    expect(hasJpegSignature(new Uint8Array([0x89, 0x50, 0x4e]))).toBe(false);
  });

  it("parses page numbers and ranges, treating a blank selection as all pages", () => {
    expect(parsePageSelection(" 2, 4-5, 2 ", 6)).toEqual([1, 3, 4]);
    expect(parsePageSelection("", 3)).toEqual([0, 1, 2]);
  });

  it("rejects malformed, reversed, and out-of-range page selections", () => {
    expect(() => parsePageSelection("1,,3", 5)).toThrow(/numbers or ranges/);
    expect(() => parsePageSelection("4-2", 5)).toThrow(/between 1 and 5/);
    expect(() => parsePageSelection("6", 5)).toThrow(/between 1 and 5/);
  });

  it("explains unsupported encrypted PDFs", () => {
    expect(
      getPdfErrorMessage(new Error("Input document is encrypted")),
    ).toMatch(/password-protected or encrypted/);
  });
});
