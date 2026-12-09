export type JsonFormatMode = "pretty" | "compact";

export type MarkdownInlineToken =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "strong"; children: MarkdownInlineToken[] }
  | { type: "emphasis"; children: MarkdownInlineToken[] }
  | {
      type: "link";
      href: string;
      children: MarkdownInlineToken[];
    };

export type MarkdownBlock =
  | {
      type: "heading" | "paragraph" | "quote";
      level?: number;
      content: MarkdownInlineToken[];
    }
  | { type: "list"; ordered: boolean; items: MarkdownInlineToken[][] }
  | { type: "code"; language: string; content: string };

const voidHtmlTags = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);
const inlineHtmlTags = new Set([
  "a",
  "abbr",
  "b",
  "code",
  "em",
  "i",
  "label",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
]);

export function formatHtml(input: string): string {
  if (!input.trim()) throw new Error("Enter HTML to format.");
  validateHtmlTags(input);

  const document = new DOMParser().parseFromString(input, "text/html");
  const hasHtmlRoot = /<html(?:\s|>)/i.test(input);
  const nodes = hasHtmlRoot
    ? [document.documentElement]
    : Array.from(document.body.childNodes);
  return nodes.flatMap((node) => formatHtmlNode(node, 0)).join("\n");
}

function validateHtmlTags(input: string): void {
  if (input.includes("<!--") && !input.includes("-->")) {
    throw new Error("An HTML comment is not closed.");
  }

  const tags =
    /<!--[\s\S]*?-->|<![^>]*>|<\/?([a-z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  const stack: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = tags.exec(input))) {
    const tagName = match[1]?.toLowerCase();
    if (!tagName) continue;

    const token = match[0];
    if (token.startsWith("</")) {
      const openTag = stack.pop();
      if (openTag !== tagName) {
        throw new Error(`Unexpected closing tag </${tagName}>.`);
      }
      continue;
    }
    if (voidHtmlTags.has(tagName) || /\/\s*>$/.test(token)) continue;
    stack.push(tagName);

    if (tagName === "script" || tagName === "style") {
      const closingTag = new RegExp(`<\\/\\s*${tagName}\\s*>`, "ig");
      closingTag.lastIndex = tags.lastIndex;
      const closingMatch = closingTag.exec(input);
      if (!closingMatch) {
        throw new Error(`The <${tagName}> tag is not closed.`);
      }
      tags.lastIndex = closingMatch.index;
    }
  }

  const unfinishedTag = input.match(/<\/?[a-z][^>]*$/i);
  if (unfinishedTag) {
    throw new Error("An HTML tag is missing its closing >.");
  }
  if (stack.length) {
    throw new Error(`The <${stack[stack.length - 1]}> tag is not closed.`);
  }
}

function formatHtmlNode(node: Node, depth: number): string[] {
  const indent = "  ".repeat(depth);
  if (node.nodeType === 8) return [`${indent}<!--${node.textContent ?? ""}-->`];
  if (node.nodeType !== 1) return [];

  const element = node as Element;
  const tagName = element.tagName.toLowerCase();
  const children = Array.from(element.childNodes);
  if (voidHtmlTags.has(tagName) || !children.length) {
    return [`${indent}${element.outerHTML}`];
  }

  const hasText = children.some(
    (child) => child.nodeType === 3 && Boolean(child.textContent?.trim()),
  );
  const childElements = children.filter((child) => child.nodeType === 1);
  const allChildrenInline =
    childElements.length > 0 &&
    childElements.every((child) =>
      inlineHtmlTags.has((child as Element).tagName.toLowerCase()),
    );
  if (hasText || allChildrenInline) {
    return [`${indent}${element.outerHTML}`];
  }

  const formattedChildren = children.flatMap((child) =>
    child.nodeType === 3 && !child.textContent?.trim()
      ? []
      : formatHtmlNode(child, depth + 1),
  );
  if (!formattedChildren.length) return [`${indent}${element.outerHTML}`];
  return [
    `${indent}<${element.tagName.toLowerCase()}${formatHtmlAttributes(element)}>`,
    ...formattedChildren,
    `${indent}</${tagName}>`,
  ];
}

function formatHtmlAttributes(element: Element): string {
  return Array.from(element.attributes)
    .map(
      (attribute) =>
        ` ${attribute.name}="${attribute.value
          .replace(/&/g, "&amp;")
          .replace(/"/g, "&quot;")}"`,
    )
    .join("");
}

export function formatXml(input: string): string {
  if (!input.trim()) throw new Error("Enter XML to format.");
  const document = new DOMParser().parseFromString(input, "application/xml");
  if (document.getElementsByTagName("parsererror").length) {
    throw new Error(
      "Invalid XML. Check that tags, quotes and entities are well-formed.",
    );
  }
  const serializer = new XMLSerializer();
  return Array.from(document.childNodes)
    .map((node) => formatXmlNode(node, 0, serializer))
    .filter(Boolean)
    .join("\n");
}

function formatXmlNode(
  node: Node,
  depth: number,
  serializer: XMLSerializer,
): string {
  const indent = "  ".repeat(depth);
  if (node.nodeType !== 1) {
    const value = serializer.serializeToString(node);
    return value.trim() ? `${indent}${value}` : "";
  }

  const element = node as Element;
  const attributes = Array.from(element.attributes)
    .map(
      (attribute) =>
        ` ${attribute.name}="${escapeXmlAttribute(attribute.value)}"`,
    )
    .join("");
  const children = Array.from(element.childNodes);
  if (!children.length) return `${indent}<${element.tagName}${attributes}/>`;

  const hasElementChildren = children.some((child) => child.nodeType === 1);
  const hasText = children.some(
    (child) => child.nodeType === 3 && Boolean(child.textContent?.trim()),
  );
  if (!hasElementChildren || hasText) {
    return `${indent}<${element.tagName}${attributes}>${children
      .map((child) => serializer.serializeToString(child))
      .join("")}</${element.tagName}>`;
  }

  const formattedChildren = children
    .map((child) => formatXmlNode(child, depth + 1, serializer))
    .filter(Boolean);
  return [
    `${indent}<${element.tagName}${attributes}>`,
    ...formattedChildren,
    `${indent}</${element.tagName}>`,
  ].join("\n");
}

function escapeXmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/\r/g, "&#13;")
    .replace(/\n/g, "&#10;")
    .replace(/\t/g, "&#9;");
}

export function convertTimestamp(input: string): string {
  const value = input.trim();
  if (!value) throw new Error("Enter a Unix timestamp or date.");

  let date: Date;
  if (/^[+-]?\d+(?:\.\d+)?$/.test(value)) {
    const timestamp = Number(value);
    const milliseconds =
      Math.abs(timestamp) < 100_000_000_000 ? timestamp * 1000 : timestamp;
    date = new Date(milliseconds);
  } else {
    date = new Date(value);
  }

  if (!Number.isFinite(date.getTime())) {
    throw new Error("Enter a valid Unix timestamp or ISO date.");
  }
  return [
    `UTC: ${date.toISOString()}`,
    `Unix seconds: ${Math.floor(date.getTime() / 1000)}`,
    `Unix milliseconds: ${date.getTime()}`,
  ].join("\n");
}

type RgbColor = { red: number; green: number; blue: number };
export type ColorFormats = { hex: string; rgb: string; hsl: string };

export function convertColor(input: string): string {
  const { hex, rgb, hsl } = getColorFormats(input);
  return [`HEX: ${hex}`, `RGB: ${rgb}`, `HSL: ${hsl}`].join("\n");
}

export function getColorFormats(input: string): ColorFormats {
  const value = input.trim();
  if (!value) throw new Error("Enter a HEX, RGB or HSL color.");

  let rgb: RgbColor;
  const hexMatch = value.match(/^#?([\da-f]{3}|[\da-f]{6})$/i);
  if (hexMatch) {
    const digits =
      hexMatch[1].length === 3
        ? Array.from(hexMatch[1], (digit) => `${digit}${digit}`).join("")
        : hexMatch[1];
    rgb = {
      red: parseInt(digits.slice(0, 2), 16),
      green: parseInt(digits.slice(2, 4), 16),
      blue: parseInt(digits.slice(4, 6), 16),
    };
  } else {
    const rgbMatch = value.match(
      /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i,
    );
    const hslMatch = value.match(
      /^hsl\(\s*(-?\d+(?:\.\d+)?)(?:deg)?\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\)$/i,
    );
    if (rgbMatch) {
      const channels = rgbMatch.slice(1).map(Number);
      if (channels.some((channel) => channel > 255)) {
        throw new Error("RGB channels must be between 0 and 255.");
      }
      rgb = { red: channels[0], green: channels[1], blue: channels[2] };
    } else if (hslMatch) {
      const hue = Number(hslMatch[1]);
      const saturation = Number(hslMatch[2]);
      const lightness = Number(hslMatch[3]);
      if (saturation > 100 || lightness > 100) {
        throw new Error("HSL saturation and lightness must be 0–100%.");
      }
      rgb = hslToRgb(hue, saturation, lightness);
    } else {
      throw new Error("Use #RGB, #RRGGBB, rgb(r, g, b) or hsl(h, s%, l%).");
    }
  }

  const hex = `#${[rgb.red, rgb.green, rgb.blue]
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")}`;
  const { hue, saturation, lightness } = rgbToHsl(rgb);
  return {
    hex,
    rgb: `rgb(${rgb.red}, ${rgb.green}, ${rgb.blue})`,
    hsl: `hsl(${hue}deg, ${saturation}%, ${lightness}%)`,
  };
}

function hslToRgb(
  hue: number,
  saturation: number,
  lightness: number,
): RgbColor {
  const normalizedHue = ((hue % 360) + 360) % 360;
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const segment = normalizedHue / 60;
  const secondary = chroma * (1 - Math.abs((segment % 2) - 1));
  const [red, green, blue] =
    segment < 1
      ? [chroma, secondary, 0]
      : segment < 2
        ? [secondary, chroma, 0]
        : segment < 3
          ? [0, chroma, secondary]
          : segment < 4
            ? [0, secondary, chroma]
            : segment < 5
              ? [secondary, 0, chroma]
              : [chroma, 0, secondary];
  const match = l - chroma / 2;
  return {
    red: Math.round((red + match) * 255),
    green: Math.round((green + match) * 255),
    blue: Math.round((blue + match) * 255),
  };
}

function rgbToHsl({ red, green, blue }: RgbColor) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const maximum = Math.max(r, g, b);
  const minimum = Math.min(r, g, b);
  const difference = maximum - minimum;
  const lightness = (maximum + minimum) / 2;
  let hue = 0;
  let saturation = 0;

  if (difference) {
    saturation = difference / (1 - Math.abs(2 * lightness - 1));
    switch (maximum) {
      case r:
        hue = ((g - b) / difference) % 6;
        break;
      case g:
        hue = (b - r) / difference + 2;
        break;
      default:
        hue = (r - g) / difference + 4;
    }
    hue *= 60;
  }
  return {
    hue: Math.round(((hue + 360) % 360) * 10) / 10,
    saturation: Math.round(saturation * 1000) / 10,
    lightness: Math.round(lightness * 1000) / 10,
  };
}

export function parseMarkdown(input: string): MarkdownBlock[] {
  if (!input.trim()) throw new Error("Enter Markdown to preview.");
  const lines = input.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^\s*```([\w+-]*)\s*$/);
    if (fence) {
      const codeLines: string[] = [];
      const startLine = index + 1;
      index += 1;
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index === lines.length) {
        throw new Error(
          `The code fence opened on line ${startLine} is not closed.`,
        );
      }
      blocks.push({
        type: "code",
        language: fence[1],
        content: codeLines.join("\n"),
      });
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length,
        content: parseInlineMarkdown(heading[2]),
      });
      index += 1;
      continue;
    }

    const listItem = line.match(/^\s*((?:[-*+])|(?:\d+[.)]))\s+(.+)$/);
    if (listItem) {
      const ordered = /^\d/.test(listItem[1]);
      const items: MarkdownInlineToken[][] = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\s*((?:[-*+])|(?:\d+[.)]))\s+(.+)$/);
        if (!item || /^\d/.test(item[1]) !== ordered) break;
        items.push(parseInlineMarkdown(item[2]));
        index += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      blocks.push({
        type: "quote",
        content: parseInlineMarkdown(quote.join(" ")),
      });
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(?:#{1,6}\s|```|\s*>|\s*(?:[-*+]|\d+[.)])\s+)/.test(lines[index])
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push({
      type: "paragraph",
      content: parseInlineMarkdown(paragraph.join(" ")),
    });
  }
  return blocks;
}

function parseInlineMarkdown(input: string): MarkdownInlineToken[] {
  const pattern =
    /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_/g;
  const tokens: MarkdownInlineToken[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(input))) {
    if (match.index > cursor) {
      tokens.push({ type: "text", value: input.slice(cursor, match.index) });
    }
    if (match[1] !== undefined) {
      tokens.push({ type: "code", value: match[1] });
    } else if (match[2] !== undefined) {
      const href = match[3];
      if (!isSafeMarkdownHref(href)) {
        throw new Error(
          "Markdown links must use a safe web, mail or local URL.",
        );
      }
      tokens.push({
        type: "link",
        href,
        children: [{ type: "text", value: match[2] }],
      });
    } else if (match[4] !== undefined || match[5] !== undefined) {
      tokens.push({
        type: "strong",
        children: parseInlineMarkdown(match[4] ?? match[5]),
      });
    } else {
      tokens.push({
        type: "emphasis",
        children: parseInlineMarkdown(match[6] ?? match[7]),
      });
    }
    cursor = pattern.lastIndex;
  }
  if (cursor < input.length) {
    tokens.push({ type: "text", value: input.slice(cursor) });
  }
  return tokens;
}

function isSafeMarkdownHref(href: string): boolean {
  return (
    /^(?:https?:\/\/|mailto:)/i.test(href) ||
    href.startsWith("#") ||
    (href.startsWith("/") && !href.startsWith("//")) ||
    href.startsWith("./") ||
    href.startsWith("../")
  );
}

export function runDeveloperTool(
  slug: string,
  input: string,
  jsonMode: JsonFormatMode = "pretty",
): string {
  if (slug === "uuid-generator") return generateUuid();
  if (!input.trim()) throw new Error("Enter an example or value to continue.");

  if (slug === "json-formatter" || slug === "json-validator") {
    const parsed: unknown = JSON.parse(input);
    return JSON.stringify(parsed, null, jsonMode === "pretty" ? 2 : 0);
  }
  if (slug === "base64-encoder") {
    const bytes = new TextEncoder().encode(input);
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary);
  }
  if (slug === "base64-decoder") {
    const value = input
      .replace(/\s+/g, "")
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const unpadded = value.replace(/=+$/, "");
    const paddingLength = value.length - unpadded.length;
    const requiredPadding = (4 - (unpadded.length % 4)) % 4;
    if (
      !/^[A-Za-z0-9+/]*$/.test(unpadded) ||
      unpadded.length % 4 === 1 ||
      (paddingLength > 0 &&
        (value.length % 4 !== 0 || paddingLength !== requiredPadding))
    ) {
      throw new Error("Enter valid Base64 text.");
    }
    const padded = unpadded.padEnd(Math.ceil(unpadded.length / 4) * 4, "=");
    try {
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, (character) =>
        character.charCodeAt(0),
      );
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw new Error("Base64 must contain valid UTF-8 text.");
    }
  }
  if (slug === "url-encoder") return encodeURIComponent(input);
  if (slug === "url-decoder") {
    try {
      return decodeURIComponent(input);
    } catch {
      throw new Error("Enter valid percent-encoded URL text.");
    }
  }
  if (slug === "html-formatter") return formatHtml(input);
  if (slug === "xml-formatter") return formatXml(input);
  if (slug === "timestamp-converter") return convertTimestamp(input);
  if (slug === "color-converter") return convertColor(input);
  if (slug === "markdown-previewer") {
    parseMarkdown(input);
    return input;
  }
  throw new Error("This developer tool is not supported.");
}

function generateUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10).join(""),
  ].join("-");
}
