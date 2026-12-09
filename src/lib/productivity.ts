export type BarcodeFormat = "CODE128" | "EAN13";

export type PasswordOptions = {
  upper: boolean;
  lower: boolean;
  numbers: boolean;
  symbols: boolean;
};

export type TextDiffLine = {
  type: "same" | "added" | "removed";
  text: string;
};

const passwordCharacterSets: Record<keyof PasswordOptions, string> = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?",
};

export function validateBarcodeValue(
  value: string,
  format: BarcodeFormat,
): string | null {
  const text = value.trim();
  if (!text) return "Enter a value to generate a barcode.";
  if (format === "CODE128") {
    if (text.length > 80)
      return "Code 128 values must be 80 characters or fewer.";
    if (!/^[\x20-\x7e]+$/.test(text)) {
      return "Code 128 supports printable ASCII characters only.";
    }
    return null;
  }
  if (!/^\d{13}$/.test(text)) {
    return "EAN-13 requires exactly 13 digits.";
  }
  const sum = Array.from(text.slice(0, 12), Number).reduce(
    (total, digit, index) => total + digit * (index % 2 === 0 ? 1 : 3),
    0,
  );
  const checkDigit = (10 - (sum % 10)) % 10;
  return Number(text[12]) === checkDigit
    ? null
    : "Enter a valid EAN-13 value with the correct check digit.";
}

export function createPassword(length: number, options: PasswordOptions) {
  if (!Number.isInteger(length) || length < 8 || length > 64) {
    throw new Error("Password length must be between 8 and 64 characters.");
  }
  const selectedSets = Object.entries(options)
    .filter(([, enabled]) => enabled)
    .map(([key]) => passwordCharacterSets[key as keyof PasswordOptions]);
  if (!selectedSets.length) {
    throw new Error("Select at least one character type.");
  }

  const cryptoProvider = globalThis.crypto;
  if (!cryptoProvider?.getRandomValues) {
    throw new Error(
      "Secure random generation is not available in this browser.",
    );
  }
  const pool = selectedSets.join("");
  const randomIndex = (maximum: number) => {
    const range = 0x100000000;
    const limit = Math.floor(range / maximum) * maximum;
    const sample = new Uint32Array(1);
    do {
      cryptoProvider.getRandomValues(sample);
    } while (sample[0] >= limit);
    return sample[0] % maximum;
  };
  const characters = selectedSets.map((set) => set[randomIndex(set.length)]);
  while (characters.length < length) {
    characters.push(pool[randomIndex(pool.length)]);
  }
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [characters[index], characters[swapIndex]] = [
      characters[swapIndex],
      characters[index],
    ];
  }
  return characters.join("");
}

export function compareTextLines(
  original: string,
  revised: string,
): TextDiffLine[] {
  const left = original ? original.split(/\r\n?|\n/) : [];
  const right = revised ? revised.split(/\r\n?|\n/) : [];
  if (left.length + right.length > 1000) {
    throw new Error("Compare up to 1,000 lines at a time.");
  }
  const rows = left.length + 1;
  const columns = right.length + 1;
  const lengths = Array.from({ length: rows }, () => new Uint16Array(columns));
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      lengths[i][j] =
        left[i] === right[j]
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const diff: TextDiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      diff.push({ type: "same", text: left[i] });
      i += 1;
      j += 1;
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) {
      diff.push({ type: "removed", text: left[i] });
      i += 1;
    } else {
      diff.push({ type: "added", text: right[j] });
      j += 1;
    }
  }
  while (i < left.length) {
    diff.push({ type: "removed", text: left[i] });
    i += 1;
  }
  while (j < right.length) {
    diff.push({ type: "added", text: right[j] });
    j += 1;
  }
  return diff;
}
