export type JsonParseResult =
  | { status: "empty"; message: string }
  | {
      status: "invalid";
      message: string;
      position?: number;
      line?: number;
      column?: number;
    }
  | { status: "valid"; value: unknown };

export type JsonDifference = {
  path: string;
  left: unknown;
  right: unknown;
};

type JsonPathToken =
  | { type: "property"; value: string }
  | { type: "index"; value: number }
  | { type: "wildcard" };

export function parseJsonInput(source: string): JsonParseResult {
  if (!source.trim()) {
    return { status: "empty", message: "Enter JSON to validate." };
  }

  try {
    return { status: "valid", value: JSON.parse(source) as unknown };
  } catch (error) {
    const rawMessage =
      error instanceof Error ? error.message : "The JSON could not be parsed.";
    const positionMatch = rawMessage.match(/\bposition\s+(\d+)\b/i);
    const lineColumnMatch = rawMessage.match(
      /\bline\s+(\d+)\s+column\s+(\d+)\b/i,
    );
    const position = positionMatch
      ? Number(positionMatch[1])
      : findJsonErrorPosition(source);
    let line = lineColumnMatch ? Number(lineColumnMatch[1]) : undefined;
    let column = lineColumnMatch ? Number(lineColumnMatch[2]) : undefined;

    if (position !== undefined && line === undefined) {
      const boundedPosition = Math.min(position, source.length);
      const preceding = source.slice(0, boundedPosition);
      const lines = preceding.split("\n");
      line = lines.length;
      column = (lines.at(-1)?.length ?? 0) + 1;
    }

    const message =
      line && column && !lineColumnMatch
        ? `${rawMessage} (line ${line}, column ${column})`
        : rawMessage;
    return { status: "invalid", message, position, line, column };
  }
}

function findJsonErrorPosition(source: string): number | undefined {
  let index = 0;
  const fail = (position = index): never => {
    throw position;
  };
  const skipWhitespace = () => {
    while (
      source[index] === " " ||
      source[index] === "\t" ||
      source[index] === "\n" ||
      source[index] === "\r"
    ) {
      index += 1;
    }
  };
  const readString = () => {
    index += 1;
    while (index < source.length) {
      const character = source[index];
      if (character === '"') {
        index += 1;
        return;
      }
      if (character === "\\") {
        const escapePosition = index;
        index += 1;
        const escape = source[index];
        if (escape === "u") {
          const digits = source.slice(index + 1, index + 5);
          if (!/^[\da-fA-F]{4}$/.test(digits)) fail(escapePosition);
          index += 5;
        } else if (escape && '"\\/bfnrt'.includes(escape)) {
          index += 1;
        } else {
          fail(escapePosition);
        }
        continue;
      }
      if (source.charCodeAt(index) < 0x20) fail(index);
      index += 1;
    }
    fail(source.length);
  };
  const parseValue = (): void => {
    skipWhitespace();
    const character = source[index];
    if (character === "{") {
      index += 1;
      skipWhitespace();
      if (source[index] === "}") {
        index += 1;
        return;
      }
      while (index < source.length) {
        if (source[index] !== '"') fail();
        readString();
        skipWhitespace();
        if (source[index] !== ":") fail();
        index += 1;
        parseValue();
        skipWhitespace();
        if (source[index] === "}") {
          index += 1;
          return;
        }
        if (source[index] !== ",") fail();
        index += 1;
        skipWhitespace();
      }
      fail(source.length);
    }
    if (character === "[") {
      index += 1;
      skipWhitespace();
      if (source[index] === "]") {
        index += 1;
        return;
      }
      while (index < source.length) {
        parseValue();
        skipWhitespace();
        if (source[index] === "]") {
          index += 1;
          return;
        }
        if (source[index] !== ",") fail();
        index += 1;
      }
      fail(source.length);
    }
    if (character === '"') {
      readString();
      return;
    }
    if (character === "t" || character === "f" || character === "n") {
      const literal =
        character === "t" ? "true" : character === "f" ? "false" : "null";
      if (!source.startsWith(literal, index)) fail();
      index += literal.length;
      return;
    }
    if (character === "-" || (character >= "0" && character <= "9")) {
      const number = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(
        source.slice(index),
      );
      if (number) {
        index += number[0].length;
        return;
      }
      fail();
    }
    fail();
  };

  try {
    parseValue();
    skipWhitespace();
    return index < source.length ? index : undefined;
  } catch (error) {
    return typeof error === "number" ? error : undefined;
  }
}

export function toPrettyJson(
  value: unknown,
  indentation: string | number,
): string {
  return JSON.stringify(value, null, indentation);
}

export function jsonToCsv(value: unknown): string {
  const rows = Array.isArray(value)
    ? value.map(flattenRecord)
    : [flattenRecord(value)];
  if (!rows.length) throw new Error("The JSON array is empty.");

  const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  if (!columns.length) columns.push("value");
  return [
    columns.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      columns.map((column) => escapeCsvCell(row[column] ?? "")).join(","),
    ),
  ].join("\r\n");
}

function flattenRecord(value: unknown): Record<string, string> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { value: csvValue(value) };
  }

  const result: Record<string, string> = {};
  flattenObject(value, "", result, 0);
  return result;
}

function flattenObject(
  value: object,
  prefix: string,
  result: Record<string, string>,
  depth: number,
): void {
  if (depth > 64) throw new Error("JSON nesting exceeds 64 levels.");
  const entries = Object.entries(value);
  if (!entries.length && prefix) {
    result[prefix] = "{}";
    return;
  }

  for (const [key, child] of entries) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (
      child !== null &&
      typeof child === "object" &&
      !Array.isArray(child) &&
      Object.keys(child).length > 0
    ) {
      flattenObject(child, path, result, depth + 1);
    } else {
      result[path] = csvValue(child);
    }
  }
}

function csvValue(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function escapeCsvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function jsonToXml(value: unknown): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<root>${xmlNode(value, 0)}</root>`;
}

function xmlNode(value: unknown, depth: number): string {
  if (depth > 64) throw new Error("JSON nesting exceeds 64 levels.");
  if (Array.isArray(value)) {
    return value
      .map((item) => `<item>${xmlNode(item, depth + 1)}</item>`)
      .join("");
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value)
      .map(
        ([key, child]) =>
          `<${xmlName(key)}>${xmlNode(child, depth + 1)}</${xmlName(key)}>`,
      )
      .join("");
  }
  return escapeXml(value === null ? "null" : String(value));
}

function xmlName(value: string): string {
  const normalized = value.replace(/[^A-Za-z0-9_.-]/g, "_");
  return /^[A-Za-z_]/.test(normalized) ? normalized : `_${normalized}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function compareJsonValues(
  left: unknown,
  right: unknown,
  maximumDifferences = 500,
): JsonDifference[] {
  const differences: JsonDifference[] = [];

  function visit(a: unknown, b: unknown, path: string, depth: number) {
    if (differences.length >= maximumDifferences) return;
    if (Object.is(a, b)) return;
    if (
      depth > 64 ||
      a === null ||
      b === null ||
      typeof a !== "object" ||
      typeof b !== "object"
    ) {
      differences.push({ path, left: a, right: b });
      return;
    }

    if (Array.isArray(a) !== Array.isArray(b)) {
      differences.push({ path, left: a, right: b });
      return;
    }

    if (Array.isArray(a) && Array.isArray(b)) {
      const length = Math.max(a.length, b.length);
      for (let index = 0; index < length; index += 1) {
        visit(a[index], b[index], `${path}[${index}]`, depth + 1);
        if (differences.length >= maximumDifferences) return;
      }
      return;
    }

    const leftObject = a as Record<string, unknown>;
    const rightObject = b as Record<string, unknown>;
    const keys = new Set([
      ...Object.keys(leftObject),
      ...Object.keys(rightObject),
    ]);
    for (const key of keys) {
      const childPath = /^[A-Za-z_$][\w$]*$/.test(key)
        ? `${path}.${key}`
        : `${path}[${JSON.stringify(key)}]`;
      if (!Object.hasOwn(leftObject, key) || !Object.hasOwn(rightObject, key)) {
        differences.push({
          path: childPath,
          left: leftObject[key],
          right: rightObject[key],
        });
      } else {
        visit(leftObject[key], rightObject[key], childPath, depth + 1);
      }
      if (differences.length >= maximumDifferences) return;
    }
  }

  visit(left, right, "$", 0);
  return differences;
}

export function queryJsonPath(
  root: unknown,
  expression: string,
): { path: string; value: unknown }[] {
  const tokens = parseJsonPath(expression);
  let matches: { path: string; value: unknown }[] = [
    { path: "$", value: root },
  ];

  for (const token of tokens) {
    const next: typeof matches = [];
    const addMatch = (match: (typeof matches)[number]) => {
      if (next.length >= 10_000) {
        throw new Error(
          "This JSONPath query returned more than 10,000 results.",
        );
      }
      next.push(match);
    };
    for (const match of matches) {
      if (token.type === "property") {
        if (
          match.value !== null &&
          typeof match.value === "object" &&
          Object.hasOwn(match.value, token.value)
        ) {
          addMatch({
            path: `${match.path}[${JSON.stringify(token.value)}]`,
            value: (match.value as Record<string, unknown>)[token.value],
          });
        }
      } else if (token.type === "index") {
        if (Array.isArray(match.value) && token.value < match.value.length) {
          addMatch({
            path: `${match.path}[${token.value}]`,
            value: match.value[token.value],
          });
        }
      } else if (Array.isArray(match.value)) {
        match.value.forEach((value, index) =>
          addMatch({ path: `${match.path}[${index}]`, value }),
        );
      } else if (match.value !== null && typeof match.value === "object") {
        for (const [key, value] of Object.entries(match.value)) {
          addMatch({
            path: `${match.path}[${JSON.stringify(key)}]`,
            value,
          });
        }
      }
    }
    matches = next;
  }

  return matches;
}

function parseJsonPath(expression: string): JsonPathToken[] {
  const input = expression.trim();
  if (!input.startsWith("$")) {
    throw new Error(
      "JSONPath must start with $. Use paths such as $.users[0].name.",
    );
  }

  const tokens: JsonPathToken[] = [];
  let index = 1;
  while (index < input.length) {
    if (input[index] === ".") {
      index += 1;
      const start = index;
      while (
        index < input.length &&
        input[index] !== "." &&
        input[index] !== "["
      ) {
        index += 1;
      }
      const property = input.slice(start, index);
      if (property === "*") {
        tokens.push({ type: "wildcard" });
      } else if (/^[A-Za-z_$][\w$-]*$/.test(property)) {
        tokens.push({ type: "property", value: property });
      } else {
        throw new Error(`Invalid JSONPath property near "${property}".`);
      }
      continue;
    }

    if (input[index] === "[") {
      const closing = findClosingBracket(input, index + 1);
      if (closing < 0) throw new Error("JSONPath is missing a closing ].");
      const selector = input.slice(index + 1, closing).trim();
      if (selector === "*") {
        tokens.push({ type: "wildcard" });
      } else if (/^\d+$/.test(selector)) {
        tokens.push({ type: "index", value: Number(selector) });
      } else if (
        (selector.startsWith('"') && selector.endsWith('"')) ||
        (selector.startsWith("'") && selector.endsWith("'"))
      ) {
        const quote = selector[0];
        const body = selector.slice(1, -1);
        const jsonString =
          quote === '"'
            ? selector
            : `"${body.replace(/\\'/g, "'").replace(/"/g, '\\"')}"`;
        try {
          tokens.push({
            type: "property",
            value: JSON.parse(jsonString) as string,
          });
        } catch {
          throw new Error("The quoted JSONPath property is invalid.");
        }
      } else {
        throw new Error(
          `Unsupported JSONPath selector "${selector}". Use a key, index or wildcard.`,
        );
      }
      index = closing + 1;
      continue;
    }

    throw new Error(`Unexpected character "${input[index]}" in JSONPath.`);
  }

  return tokens;
}

function findClosingBracket(input: string, start: number): number {
  let quote = "";
  let escaped = false;
  for (let index = start; index < input.length; index += 1) {
    const character = input[index];
    if (escaped) {
      escaped = false;
    } else if (character === "\\") {
      escaped = true;
    } else if (quote && character === quote) {
      quote = "";
    } else if (!quote && (character === "'" || character === '"')) {
      quote = character;
    } else if (!quote && character === "]") {
      return index;
    }
  }
  return -1;
}
