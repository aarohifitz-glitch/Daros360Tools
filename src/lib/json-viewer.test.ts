import { describe, expect, it } from "vitest";
import {
  compareJsonValues,
  jsonToCsv,
  jsonToXml,
  parseJsonInput,
  queryJsonPath,
  toPrettyJson,
} from "./json-viewer";

describe("JSON viewer processing", () => {
  it("distinguishes empty input, valid null and nested valid JSON", () => {
    expect(parseJsonInput(" \n")).toMatchObject({
      status: "empty",
      message: "Enter JSON to validate.",
    });
    expect(parseJsonInput("null")).toEqual({ status: "valid", value: null });
    expect(parseJsonInput('{"items":[{"name":"Ada"}],"enabled":true}')).toEqual(
      {
        status: "valid",
        value: { items: [{ name: "Ada" }], enabled: true },
      },
    );
  });

  it("returns useful source coordinates for invalid JSON without throwing", () => {
    const result = parseJsonInput('{\n  "name": }\n');
    expect(result.status).toBe("invalid");
    if (result.status !== "invalid") throw new Error("Expected invalid JSON");
    expect(result.line).toBe(2);
    expect(result.column).toBeGreaterThan(1);
    expect(result.message).toMatch(/position|line/i);
  });

  it("pretty-prints with the selected indentation and minifies", () => {
    const parsed = parseJsonInput('{"a":[1,2]}');
    expect(parsed.status).toBe("valid");
    if (parsed.status !== "valid") return;
    expect(toPrettyJson(parsed.value, 4)).toBe(
      '{\n    "a": [\n        1,\n        2\n    ]\n}',
    );
    expect(JSON.stringify(parsed.value)).toBe('{"a":[1,2]}');
  });

  it("converts objects and arrays to escaped CSV with nested fields", () => {
    expect(
      jsonToCsv([
        { name: "Ada, Lovelace", active: true, profile: { city: "London" } },
        { name: 'Lin "L"', active: false, profile: { city: "Oslo" } },
      ]),
    ).toBe(
      'name,active,profile.city\r\n"Ada, Lovelace",true,London\r\n"Lin ""L""",false,Oslo',
    );
    expect(jsonToCsv([null, "a,b"])).toBe('value\r\nnull\r\n"a,b"');
    expect(() => jsonToCsv([])).toThrow("array is empty");
  });

  it("converts JSON to escaped XML and sanitizes element names", () => {
    expect(jsonToXml({ "bad key": "<value & more>", tags: ["a", null] })).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<root><bad_key>&lt;value &amp; more&gt;</bad_key><tags><item>a</item><item>null</item></tags></root>',
    );
  });

  it("reports deep differences including added and removed fields", () => {
    expect(
      compareJsonValues(
        { user: { name: "Ada", age: 30 }, list: [1, 2] },
        { user: { name: "Lin" }, list: [1, 3, 4] },
      ),
    ).toEqual([
      { path: "$.user.name", left: "Ada", right: "Lin" },
      { path: "$.user.age", left: 30, right: undefined },
      { path: "$.list[1]", left: 2, right: 3 },
      { path: "$.list[2]", left: undefined, right: 4 },
    ]);
  });

  it("runs JSONPath property, quoted-key, index and wildcard queries", () => {
    const value = {
      users: [{ name: "Ada" }, { name: "Lin" }],
      "key with spaces": { ok: true },
    };
    expect(queryJsonPath(value, "$.users[*].name")).toEqual([
      { path: '$["users"][0]["name"]', value: "Ada" },
      { path: '$["users"][1]["name"]', value: "Lin" },
    ]);
    expect(queryJsonPath(value, "$.users[1].name")).toEqual([
      { path: '$["users"][1]["name"]', value: "Lin" },
    ]);
    expect(queryJsonPath(value, `$["key with spaces"].ok`)).toEqual([
      { path: '$["key with spaces"]["ok"]', value: true },
    ]);
    expect(() => queryJsonPath(value, "users.name")).toThrow(
      "must start with $",
    );
  });

  it("handles large arrays without changing parsed values", () => {
    const source = JSON.stringify({
      values: Array.from({ length: 10_000 }, (_, i) => i),
    });
    const result = parseJsonInput(source);
    expect(result.status).toBe("valid");
    if (result.status === "valid") {
      expect((result.value as { values: number[] }).values).toHaveLength(
        10_000,
      );
    }
  });
});
