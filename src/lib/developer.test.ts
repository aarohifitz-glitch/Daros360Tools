import { describe, expect, it } from "vitest";
import {
  convertColor,
  convertTimestamp,
  formatHtml,
  formatXml,
  parseMarkdown,
  runDeveloperTool,
} from "./developer";

describe("developer utilities", () => {
  it("formats and validates JSON in pretty and compact modes", () => {
    expect(runDeveloperTool("json-formatter", '{"a":1}', "pretty")).toBe(
      '{\n  "a": 1\n}',
    );
    expect(runDeveloperTool("json-validator", '{"a":1}', "compact")).toBe(
      '{"a":1}',
    );
    expect(() => runDeveloperTool("json-validator", '{"a":}')).toThrow();
  });

  it("encodes and validates UTF-8 Base64 and percent-encoded URLs", () => {
    const encoded = runDeveloperTool("base64-encoder", "Daros 360 Tools 🚀");
    expect(runDeveloperTool("base64-decoder", encoded)).toBe(
      "Daros 360 Tools 🚀",
    );
    expect(() => runDeveloperTool("base64-decoder", "not base64!")).toThrow(
      /valid Base64/,
    );

    expect(runDeveloperTool("url-encoder", "a value & more")).toBe(
      "a%20value%20%26%20more",
    );
    expect(runDeveloperTool("url-decoder", "a%20value%20%26%20more")).toBe(
      "a value & more",
    );
    expect(() => runDeveloperTool("url-decoder", "%E0%A4%A")).toThrow(
      /percent-encoded/,
    );
  });

  it("generates RFC 4122 version 4 UUIDs", () => {
    expect(runDeveloperTool("uuid-generator", "")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("formats balanced HTML and reports malformed tags", () => {
    expect(formatHtml("<main><h1>Title</h1><p>Text</p></main>")).toContain(
      "\n  <h1>Title</h1>",
    );
    expect(() => formatHtml("<main><p>Text</main>")).toThrow(
      /closing tag|not closed/,
    );
  });

  it("formats well-formed XML and rejects invalid XML", () => {
    expect(formatXml("<root><item>One</item><item>Two</item></root>")).toBe(
      "<root>\n  <item>One</item>\n  <item>Two</item>\n</root>",
    );
    expect(() => formatXml("<root><item></root>")).toThrow(/Invalid XML/);
  });

  it("converts Unix timestamps and validates date input", () => {
    expect(convertTimestamp("1735689600")).toContain(
      "UTC: 2025-01-01T00:00:00.000Z",
    );
    expect(convertTimestamp("1735689600000")).toContain(
      "Unix seconds: 1735689600",
    );
    expect(() => convertTimestamp("not a date")).toThrow(
      /valid Unix timestamp/,
    );
  });

  it("converts supported HEX, RGB and HSL colors and rejects invalid values", () => {
    expect(convertColor("#3366cc")).toBe(
      "HEX: #3366cc\nRGB: rgb(51, 102, 204)\nHSL: hsl(220deg, 60%, 50%)",
    );
    expect(convertColor("hsl(0, 100%, 50%)")).toContain("HEX: #ff0000");
    expect(() => convertColor("rgb(300, 0, 0)")).toThrow(/between 0 and 255/);
  });

  it("renders supported Markdown structures and blocks unsafe syntax", () => {
    const blocks = parseMarkdown(
      "# Hello\n\nA **bold** word and [link](https://example.com).\n\n- One\n- Two",
    );
    expect(blocks.map((block) => block.type)).toEqual([
      "heading",
      "paragraph",
      "list",
    ]);
    expect(() => parseMarkdown("```ts\nconst answer = 42;")).toThrow(
      /not closed/,
    );
    expect(() => parseMarkdown("[unsafe](javascript:alert(1))")).toThrow(
      /safe web/,
    );
  });
});
