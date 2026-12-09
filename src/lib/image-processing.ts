export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

export type CropRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function detectImageMime(bytes: Uint8Array): ImageMime | undefined {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return undefined;
}

export function getCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  targetAspect: number,
  focusX = 50,
  focusY = 50,
): CropRect {
  if (
    !Number.isFinite(sourceWidth) ||
    !Number.isFinite(sourceHeight) ||
    !Number.isFinite(targetAspect) ||
    sourceWidth <= 0 ||
    sourceHeight <= 0 ||
    targetAspect <= 0
  ) {
    throw new Error("Image dimensions and target ratio must be positive.");
  }

  const clampedX = Math.min(100, Math.max(0, focusX)) / 100;
  const clampedY = Math.min(100, Math.max(0, focusY)) / 100;
  const sourceAspect = sourceWidth / sourceHeight;
  if (sourceAspect > targetAspect) {
    const width = sourceHeight * targetAspect;
    return {
      x: (sourceWidth - width) * clampedX,
      y: 0,
      width,
      height: sourceHeight,
    };
  }
  const height = sourceWidth / targetAspect;
  return {
    x: 0,
    y: (sourceHeight - height) * clampedY,
    width: sourceWidth,
    height,
  };
}

export function validateCropRect(
  sourceWidth: number,
  sourceHeight: number,
  crop: CropRect,
): CropRect {
  const values = [crop.x, crop.y, crop.width, crop.height];
  if (
    values.some((value) => !Number.isSafeInteger(value)) ||
    crop.x < 0 ||
    crop.y < 0 ||
    crop.width < 1 ||
    crop.height < 1 ||
    crop.x + crop.width > sourceWidth ||
    crop.y + crop.height > sourceHeight
  ) {
    throw new Error("Crop area must be whole pixels inside the image bounds.");
  }
  return crop;
}

export function getRotatedDimensions(
  width: number,
  height: number,
  degrees: number,
) {
  const radians = (degrees * Math.PI) / 180;
  const rotatedWidth =
    Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians));
  const rotatedHeight =
    Math.abs(width * Math.sin(radians)) + Math.abs(height * Math.cos(radians));
  return {
    width: Math.ceil(rotatedWidth - 1e-10),
    height: Math.ceil(rotatedHeight - 1e-10),
  };
}

export function fitWithinBounds(
  sourceWidth: number,
  sourceHeight: number,
  maxWidth: number,
  maxHeight: number,
) {
  if (
    [sourceWidth, sourceHeight, maxWidth, maxHeight].some(
      (value) => !Number.isFinite(value) || value <= 0,
    )
  ) {
    throw new Error("Image dimensions must be positive numbers.");
  }
  const scale = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight);
  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
