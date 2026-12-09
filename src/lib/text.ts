export type CaseStyle =
  "uppercase" | "lowercase" | "title" | "sentence" | "camel" | "snake";

export type TextFormatMode = "clean" | "join" | "wrap";

const graphemeSegmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

function splitGraphemes(value: string): string[] {
  if (graphemeSegmenter)
    return Array.from(
      graphemeSegmenter.segment(value),
      ({ segment }) => segment,
    );
  return Array.from(value);
}

function normalizeLineBreaks(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

export function wordCount(value: string): number {
  const words = value.trim().match(/\S+/g);
  return words ? words.length : 0;
}

export function textStats(value: string) {
  const normalized = normalizeLineBreaks(value);
  const lines = value.length ? normalized.split("\n") : [];
  return {
    words: wordCount(value),
    characters: splitGraphemes(value).length,
    charactersWithoutSpaces: splitGraphemes(value.replace(/\s/gu, "")).length,
    sentences: value.trim()
      ? value.split(/[.!?]+/).filter((item) => item.trim()).length
      : 0,
    paragraphs: value.trim()
      ? normalized.split(/\n\s*\n/).filter((item) => item.trim()).length
      : 0,
    lines: lines.length,
  };
}

export function convertCase(value: string, style: CaseStyle): string {
  if (style === "uppercase") return value.toLocaleUpperCase();
  if (style === "lowercase") return value.toLocaleLowerCase();
  if (style === "title") {
    return value
      .toLocaleLowerCase()
      .replace(
        /(^|[\s([{])([\p{L}\p{N}])/gu,
        (_, prefix, character: string) =>
          prefix + character.toLocaleUpperCase(),
      );
  }
  if (style === "sentence") {
    return value
      .toLocaleLowerCase()
      .replace(
        /(^|[.!?]\s+)(\p{L})/gu,
        (_, prefix, character: string) =>
          prefix + character.toLocaleUpperCase(),
      );
  }

  const words = value
    .trim()
    .split(/[\s_-]+/u)
    .filter(Boolean)
    .map((word) => word.toLocaleLowerCase());
  if (style === "snake") return words.join("_");
  return words
    .map((word, index) =>
      index === 0 ? word : word[0].toLocaleUpperCase() + word.slice(1),
    )
    .join("");
}

export function removeDuplicateLines(
  value: string,
  options: { ignoreCase?: boolean; trimForComparison?: boolean } = {},
): string {
  const seen = new Set<string>();
  return normalizeLineBreaks(value)
    .split("\n")
    .filter((line) => {
      let key = options.trimForComparison ? line.trim() : line;
      if (options.ignoreCase) key = key.toLocaleLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join("\n");
}

export function removeExtraSpaces(value: string): string {
  return normalizeLineBreaks(value)
    .replace(/[^\S\n]+/gu, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

export function reverseText(
  value: string,
  mode: "characters" | "lines" = "characters",
): string {
  const parts =
    mode === "lines"
      ? normalizeLineBreaks(value).split("\n")
      : splitGraphemes(value);
  return parts.reverse().join(mode === "lines" ? "\n" : "");
}

export function sortLines(
  value: string,
  options: { descending?: boolean; ignoreCase?: boolean } = {},
): string {
  const { descending = false, ignoreCase = false } = options;
  return normalizeLineBreaks(value)
    .split("\n")
    .sort((left, right) => {
      const comparison = left.localeCompare(right, undefined, {
        sensitivity: ignoreCase ? "base" : "variant",
      });
      return descending ? -comparison : comparison;
    })
    .join("\n");
}

function wrapParagraph(value: string, width: number): string {
  const words = value.split(/\s+/u).filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    if (!line) {
      line = word;
    } else if (line.length + word.length + 1 <= width) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.join("\n");
}

export function formatText(
  value: string,
  mode: TextFormatMode = "clean",
  wrapWidth = 80,
): string {
  const normalized = normalizeLineBreaks(value)
    .split("\n")
    .map((line) => line.trim().replace(/[ \t]+/gu, " "))
    .join("\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();

  if (mode === "clean" || !normalized) return normalized;

  const paragraphs = normalized
    .split(/\n\s*\n/u)
    .map((paragraph) => paragraph.split("\n").join(" "))
    .filter(Boolean);

  if (mode === "join") return paragraphs.join("\n\n");
  if (!Number.isSafeInteger(wrapWidth) || wrapWidth < 20 || wrapWidth > 200) {
    throw new Error("Wrap width must be a whole number between 20 and 200.");
  }
  return paragraphs
    .map((paragraph) => wrapParagraph(paragraph, wrapWidth))
    .join("\n\n");
}
