import { describe, expect, it } from "vitest";
import {
  compareTextLines,
  createPassword,
  validateBarcodeValue,
} from "./productivity";

describe("productivity utilities", () => {
  it("validates Code 128 values and EAN-13 check digits", () => {
    expect(validateBarcodeValue("  Item 42 ", "CODE128")).toBeNull();
    expect(validateBarcodeValue("line\nbreak", "CODE128")).toMatch(/ASCII/);
    expect(validateBarcodeValue("5901234123457", "EAN13")).toBeNull();
    expect(validateBarcodeValue("5901234123456", "EAN13")).toMatch(
      /check digit/,
    );
    expect(validateBarcodeValue("123", "EAN13")).toMatch(/13 digits/);
  });

  it("creates passwords within range and includes each selected character set", () => {
    const options = { upper: true, lower: true, numbers: true, symbols: true };
    const password = createPassword(32, options);
    expect(password).toHaveLength(32);
    expect(password).toMatch(/[A-Z]/);
    expect(password).toMatch(/[a-z]/);
    expect(password).toMatch(/\d/);
    expect(password).toMatch(/[!@#$%^&*()[\]{};:,.<>?_=+-]/);
    expect(() =>
      createPassword(7, {
        upper: true,
        lower: false,
        numbers: false,
        symbols: false,
      }),
    ).toThrow(/between 8 and 64/);
    expect(() =>
      createPassword(16, {
        upper: false,
        lower: false,
        numbers: false,
        symbols: false,
      }),
    ).toThrow(/at least one/);
  });

  it("compares changed lines and handles empty or oversized inputs", () => {
    expect(compareTextLines("keep\nremove", "keep\nadd")).toEqual([
      { type: "same", text: "keep" },
      { type: "removed", text: "remove" },
      { type: "added", text: "add" },
    ]);
    expect(compareTextLines("", "")).toEqual([]);
    expect(() =>
      compareTextLines(
        Array.from({ length: 501 }, (_, index) => `${index}`).join("\n"),
        Array.from({ length: 500 }, (_, index) => `${index}`).join("\n"),
      ),
    ).toThrow(/1,000 lines/);
  });
});
