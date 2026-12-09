export function hasPdfSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function hasJpegSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  );
}

export function parsePageSelection(
  selection: string,
  pageCount: number,
): number[] {
  if (!Number.isSafeInteger(pageCount) || pageCount < 1) {
    throw new Error("The PDF must contain at least one page.");
  }

  const trimmedSelection = selection.trim();
  if (!trimmedSelection) {
    return Array.from({ length: pageCount }, (_, index) => index);
  }

  const pages = new Set<number>();
  for (const token of trimmedSelection.split(",")) {
    const match = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(token.trim());
    if (!match) {
      throw new Error("Enter pages as numbers or ranges, for example 1, 3-5.");
    }

    const first = Number(match[1]);
    const last = Number(match[2] ?? match[1]);
    if (
      !Number.isSafeInteger(first) ||
      !Number.isSafeInteger(last) ||
      first < 1 ||
      last < first ||
      last > pageCount
    ) {
      throw new Error(`Page numbers must be between 1 and ${pageCount}.`);
    }

    for (let page = first; page <= last; page += 1) {
      pages.add(page - 1);
    }
  }

  return [...pages];
}

export function getPdfErrorMessage(error: unknown): string {
  const message =
    error instanceof Error ? error.message : "The PDF could not be processed.";

  if (/encrypt|password/i.test(message)) {
    return "This PDF is password-protected or encrypted and cannot be processed in the browser.";
  }
  if (/invalid pdf|pdf header|failed to parse|unexpected end/i.test(message)) {
    return "This file is not a valid or readable PDF. Please choose another PDF.";
  }
  return message;
}
