import { describe, expect, it } from "vitest";
import {
  convertCase,
  formatText,
  removeDuplicateLines,
  removeExtraSpaces,
  reverseText,
  sortLines,
  textStats,
  wordCount,
} from "./text";

describe("text utilities", () => {
  it("counts words, Unicode graphemes, lines, and paragraphs", () => {
    expect(wordCount("Hello   clean world")).toBe(3);
    expect(textStats("A🙂 e\u0301\n\nNext")).toEqual({
      words: 3,
      characters: 10,
      charactersWithoutSpaces: 7,
      sentences: 1,
      paragraphs: 2,
      lines: 3,
    });
  });

  it("returns zero counts for empty input", () => {
    expect(textStats("").characters).toBe(0);
    expect(textStats("").words).toBe(0);
    expect(textStats("").lines).toBe(0);
  });

  it("converts common case styles", () => {
    expect(convertCase("hELLO wORLD", "uppercase")).toBe("HELLO WORLD");
    expect(convertCase("hELLO wORLD", "lowercase")).toBe("hello world");
    expect(convertCase("hello world", "title")).toBe("Hello World");
    expect(convertCase("hello. NEXT!", "sentence")).toBe("Hello. Next!");
    expect(convertCase("Hello world-name", "camel")).toBe("helloWorldName");
    expect(convertCase("Hello world-name", "snake")).toBe("hello_world_name");
  });

  it("removes duplicate lines using optional case and whitespace matching", () => {
    expect(removeDuplicateLines("A\nA\na")).toBe("A\na");
    expect(
      removeDuplicateLines(" A \na\nB", {
        ignoreCase: true,
        trimForComparison: true,
      }),
    ).toBe(" A \nB");
  });

  it("normalizes whitespace without removing line breaks", () => {
    expect(removeExtraSpaces("  alpha \t beta  \r\n gamma  ")).toBe(
      "alpha beta\ngamma",
    );
  });

  it("reverses graphemes or line order and sorts in either direction", () => {
    expect(reverseText("A🙂e\u0301")).toBe("e\u0301🙂A");
    expect(reverseText("one\ntwo", "lines")).toBe("two\none");
    expect(sortLines("pear\nApple\nbanana")).toBe("Apple\nbanana\npear");
    expect(sortLines("pear\nApple\nbanana", { descending: true })).toBe(
      "pear\nbanana\nApple",
    );
  });

  it("cleans, joins, and wraps text with validated line widths", () => {
    expect(formatText("  alpha   beta \n\n\n gamma ", "clean")).toBe(
      "alpha beta\n\ngamma",
    );
    expect(formatText("  alpha \n beta\n\n gamma ", "join")).toBe(
      "alpha beta\n\ngamma",
    );
    expect(formatText("one two three four five six", "wrap", 20)).toBe(
      "one two three four\nfive six",
    );
    expect(() => formatText("some text", "wrap", 201)).toThrow(
      /between 20 and 200/,
    );
  });
});
