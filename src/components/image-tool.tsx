"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import type { ImageMime, CropRect } from "@/lib/image-processing";
import {
  detectImageMime,
  fitWithinBounds,
  formatFileSize,
  getCoverCrop,
  getRotatedDimensions,
  validateCropRect,
} from "@/lib/image-processing";

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 50_000_000;
const MAX_IMAGE_DIMENSION = 12_000;
const PASSPORT_WIDTH = 413;
const PASSPORT_HEIGHT = 531;
const imageTypes = ["image/jpeg", "image/png", "image/webp"] as const;
const fieldClassName =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-violet-950";

type SourceImage = {
  file: File;
  mime: ImageMime;
  width: number;
  height: number;
  url: string;
};

type ImageResult = {
  blob: Blob;
  url: string;
  filename: string;
  width?: number;
  height?: number;
};

type ImageFormat = ImageMime;

function isImageFormat(value: string): value is ImageFormat {
  return imageTypes.some((type) => type === value);
}

function rasterExtension(mime: ImageFormat) {
  return mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : "webp";
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: ImageFormat,
  quality: number,
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Your browser could not encode this image."));
          return;
        }
        if (blob.type !== type) {
          reject(
            new Error(
              `This browser cannot export ${rasterExtension(type).toUpperCase()} images. Choose another output format.`,
            ),
          );
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

function validateOutputSize(width: number, height: number) {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 1 ||
    height < 1
  ) {
    throw new Error("Enter valid whole-number image dimensions.");
  }
  if (
    width > MAX_IMAGE_DIMENSION ||
    height > MAX_IMAGE_DIMENSION ||
    width * height > MAX_IMAGE_PIXELS
  ) {
    throw new Error(
      "The output would be too large. Keep each side at or below 12,000 px and the image below 50 megapixels.",
    );
  }
}

export function ImageTool({ slug }: { slug: string }) {
  const [source, setSource] = useState<SourceImage | null>(null);
  const [result, setResult] = useState<ImageResult | null>(null);
  const [outputFormat, setOutputFormat] = useState<ImageFormat>("image/webp");
  const [quality, setQuality] = useState(82);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [keepAspect, setKeepAspect] = useState(true);
  const [cropX, setCropX] = useState("0");
  const [cropY, setCropY] = useState("0");
  const [cropWidth, setCropWidth] = useState("");
  const [cropHeight, setCropHeight] = useState("");
  const [rotation, setRotation] = useState(90);
  const [passportFocusX, setPassportFocusX] = useState(50);
  const [passportFocusY, setPassportFocusY] = useState(50);
  const [squareSize, setSquareSize] = useState(1024);
  const [squareMode, setSquareMode] = useState<"crop" | "pad">("crop");
  const [squareBackground, setSquareBackground] = useState("#ffffff");
  const [squareFocusX, setSquareFocusX] = useState(50);
  const [squareFocusY, setSquareFocusY] = useState(50);
  const [pdfPageSize, setPdfPageSize] = useState<"a4" | "letter" | "image">(
    "a4",
  );
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [processing, setProcessing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const objectUrls = useRef(new Set<string>());

  useEffect(
    () => () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current.clear();
    },
    [],
  );

  function createObjectUrl(blob: Blob) {
    const url = URL.createObjectURL(blob);
    objectUrls.current.add(url);
    return url;
  }

  function releaseObjectUrl(url?: string) {
    if (url && objectUrls.current.delete(url)) URL.revokeObjectURL(url);
  }

  async function selectImage(file?: File) {
    setError("");
    setStatus("");
    releaseObjectUrl(source?.url);
    releaseObjectUrl(result?.url);
    setSource(null);
    setResult(null);
    if (!file) return;
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      setError("Choose a non-empty image file smaller than 25 MB.");
      return;
    }

    setProcessing(true);
    try {
      const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      const mime = detectImageMime(signature);
      if (!mime) {
        throw new Error(
          "This file is not a supported JPEG, PNG or WebP image.",
        );
      }
      if (slug === "jpg-to-png" && mime !== "image/jpeg") {
        throw new Error("Choose a JPG or JPEG image for this converter.");
      }
      if (slug === "png-to-jpg" && mime !== "image/png") {
        throw new Error("Choose a PNG image for this converter.");
      }

      const bitmap = await createImageBitmap(file);
      try {
        if (
          bitmap.width > MAX_IMAGE_DIMENSION ||
          bitmap.height > MAX_IMAGE_DIMENSION ||
          bitmap.width * bitmap.height > MAX_IMAGE_PIXELS
        ) {
          throw new Error(
            "This image is too large to process safely. Maximum dimensions are 12,000 px per side and 50 megapixels total.",
          );
        }
        const url = createObjectUrl(file);
        setSource({
          file,
          mime,
          width: bitmap.width,
          height: bitmap.height,
          url,
        });
        setOutputFormat(slug === "image-compressor" ? "image/webp" : mime);
        setWidth(String(bitmap.width));
        setHeight(String(bitmap.height));
        setCropX("0");
        setCropY("0");
        setCropWidth(String(bitmap.width));
        setCropHeight(String(bitmap.height));
      } finally {
        bitmap.close();
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The selected image could not be opened.",
      );
    } finally {
      setProcessing(false);
    }
  }

  function resetTool() {
    releaseObjectUrl(source?.url);
    releaseObjectUrl(result?.url);
    setSource(null);
    setResult(null);
    setError("");
    setStatus("");
    setQuality(82);
    setKeepAspect(true);
    setRotation(90);
    setPassportFocusX(50);
    setPassportFocusY(50);
    setSquareSize(1024);
    setSquareMode("crop");
    setSquareBackground("#ffffff");
    setSquareFocusX(50);
    setSquareFocusY(50);
    setPdfPageSize("a4");
    if (fileInput.current) fileInput.current.value = "";
  }

  function updateWidth(value: string) {
    setWidth(value);
    const newWidth = Number(value);
    if (keepAspect && source && Number.isFinite(newWidth) && newWidth > 0) {
      setHeight(
        String(
          Math.max(1, Math.round((newWidth * source.height) / source.width)),
        ),
      );
    }
  }

  function updateHeight(value: string) {
    setHeight(value);
    const newHeight = Number(value);
    if (keepAspect && source && Number.isFinite(newHeight) && newHeight > 0) {
      setWidth(
        String(
          Math.max(1, Math.round((newHeight * source.width) / source.height)),
        ),
      );
    }
  }

  const cropFields: {
    label: string;
    value: string;
    update: (value: string) => void;
  }[] = [
    { label: "Left (X)", value: cropX, update: setCropX },
    { label: "Top (Y)", value: cropY, update: setCropY },
    { label: "Width", value: cropWidth, update: setCropWidth },
    { label: "Height", value: cropHeight, update: setCropHeight },
  ];

  function getOutputFormat(mime: ImageMime): ImageFormat {
    if (slug === "jpg-to-png") return "image/png";
    if (slug === "png-to-jpg" || slug === "passport-photo-maker") {
      return "image/jpeg";
    }
    if (slug === "image-to-webp") return "image/webp";
    if (slug === "image-compressor") {
      return outputFormat === "image/png" ? "image/webp" : outputFormat;
    }
    return isImageFormat(outputFormat) ? outputFormat : mime;
  }

  async function processImage() {
    if (!source) {
      setError("Choose an image before processing.");
      return;
    }
    setError("");
    setStatus("");
    releaseObjectUrl(result?.url);
    setResult(null);
    setProcessing(true);

    let bitmap: ImageBitmap | undefined;
    let canvas: HTMLCanvasElement | undefined;
    try {
      bitmap = await createImageBitmap(source.file);
      if (slug === "image-to-pdf") {
        canvas = document.createElement("canvas");
        validateOutputSize(bitmap.width, bitmap.height);
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas processing is unavailable.");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0);
        const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.94);
        const pdf = await PDFDocument.create();
        const embeddedImage = await pdf.embedJpg(await jpeg.arrayBuffer());
        const pageDimensions: [number, number] =
          pdfPageSize === "a4"
            ? [595.28, 841.89]
            : pdfPageSize === "letter"
              ? [612, 792]
              : [embeddedImage.width, embeddedImage.height];
        const page = pdf.addPage(pageDimensions);
        const margin = pdfPageSize === "image" ? 0 : 28;
        const scale = Math.min(
          (pageDimensions[0] - margin * 2) / embeddedImage.width,
          (pageDimensions[1] - margin * 2) / embeddedImage.height,
        );
        const drawWidth = embeddedImage.width * scale;
        const drawHeight = embeddedImage.height * scale;
        page.drawImage(embeddedImage, {
          x: (pageDimensions[0] - drawWidth) / 2,
          y: (pageDimensions[1] - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight,
        });
        const bytes = await pdf.save();
        const blob = new Blob([new Uint8Array(bytes)], {
          type: "application/pdf",
        });
        setResult({
          blob,
          url: createObjectUrl(blob),
          filename: "daros-360-tools-image.pdf",
          width: bitmap.width,
          height: bitmap.height,
        });
        setStatus("PDF is ready to download.");
        return;
      }

      const mime = getOutputFormat(source.mime);
      let outputWidth = bitmap.width;
      let outputHeight = bitmap.height;
      let crop: CropRect | undefined;

      if (slug === "image-resizer") {
        outputWidth = Number(width);
        outputHeight = Number(height);
        validateOutputSize(outputWidth, outputHeight);
      } else if (slug === "image-cropper") {
        crop = validateCropRect(bitmap.width, bitmap.height, {
          x: Number(cropX),
          y: Number(cropY),
          width: Number(cropWidth),
          height: Number(cropHeight),
        });
        outputWidth = crop.width;
        outputHeight = crop.height;
        validateOutputSize(outputWidth, outputHeight);
      } else if (slug === "passport-photo-maker") {
        outputWidth = PASSPORT_WIDTH;
        outputHeight = PASSPORT_HEIGHT;
        crop = getCoverCrop(
          bitmap.width,
          bitmap.height,
          PASSPORT_WIDTH / PASSPORT_HEIGHT,
          passportFocusX,
          passportFocusY,
        );
      } else if (slug === "image-rotator") {
        ({ width: outputWidth, height: outputHeight } = getRotatedDimensions(
          bitmap.width,
          bitmap.height,
          rotation,
        ));
        validateOutputSize(outputWidth, outputHeight);
      } else if (slug === "square-image-maker") {
        if (
          !Number.isSafeInteger(squareSize) ||
          squareSize < 64 ||
          squareSize > 4096
        ) {
          throw new Error("Square output size must be between 64 and 4096 px.");
        }
        outputWidth = squareSize;
        outputHeight = squareSize;
        validateOutputSize(outputWidth, outputHeight);
        if (squareMode === "crop") {
          crop = getCoverCrop(
            bitmap.width,
            bitmap.height,
            1,
            squareFocusX,
            squareFocusY,
          );
        }
      } else {
        validateOutputSize(outputWidth, outputHeight);
      }

      canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas processing is unavailable.");
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      if (mime === "image/jpeg" || slug === "passport-photo-maker") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, outputWidth, outputHeight);
      }

      if (slug === "image-cropper" && crop) {
        context.drawImage(
          bitmap,
          crop.x,
          crop.y,
          crop.width,
          crop.height,
          0,
          0,
          outputWidth,
          outputHeight,
        );
      } else if (slug === "passport-photo-maker" && crop) {
        context.drawImage(
          bitmap,
          crop.x,
          crop.y,
          crop.width,
          crop.height,
          0,
          0,
          outputWidth,
          outputHeight,
        );
      } else if (slug === "image-rotator") {
        context.translate(outputWidth / 2, outputHeight / 2);
        context.rotate((rotation * Math.PI) / 180);
        context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
      } else if (
        slug === "square-image-maker" &&
        squareMode === "crop" &&
        crop
      ) {
        context.drawImage(
          bitmap,
          crop.x,
          crop.y,
          crop.width,
          crop.height,
          0,
          0,
          outputWidth,
          outputHeight,
        );
      } else if (slug === "square-image-maker" && squareMode === "pad") {
        context.fillStyle = squareBackground;
        context.fillRect(0, 0, outputWidth, outputHeight);
        const fitted = fitWithinBounds(
          bitmap.width,
          bitmap.height,
          outputWidth,
          outputHeight,
        );
        context.drawImage(
          bitmap,
          (outputWidth - fitted.width) / 2,
          (outputHeight - fitted.height) / 2,
          fitted.width,
          fitted.height,
        );
      } else {
        context.drawImage(bitmap, 0, 0, outputWidth, outputHeight);
      }

      const qualityValue = mime === "image/png" ? undefined : quality / 100;
      const blob = await canvasToBlob(canvas, mime, qualityValue ?? 1);
      const filename = `daros-360-tools-${slug}.${rasterExtension(mime)}`;
      setResult({
        blob,
        url: createObjectUrl(blob),
        filename,
        width: outputWidth,
        height: outputHeight,
      });
      if (slug === "image-compressor") {
        const changePercent =
          ((source.file.size - blob.size) / source.file.size) * 100;
        setStatus(
          changePercent > 0
            ? `Reduced file size by ${changePercent.toFixed(1)}%. Your original is unchanged.`
            : `This result is ${Math.abs(changePercent).toFixed(1)}% larger than the original. Try a lower quality or another format.`,
        );
      } else {
        setStatus("Image processed locally. Your original file is unchanged.");
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The image could not be processed.",
      );
    } finally {
      bitmap?.close();
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      setProcessing(false);
    }
  }

  const accept =
    slug === "jpg-to-png"
      ? "image/jpeg,.jpg,.jpeg"
      : slug === "png-to-jpg"
        ? "image/png,.png"
        : "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
  const outputMime =
    slug === "jpg-to-png"
      ? "image/png"
      : slug === "png-to-jpg" || slug === "passport-photo-maker"
        ? "image/jpeg"
        : slug === "image-to-webp"
          ? "image/webp"
          : outputFormat;
  const supportsFormatChoice = [
    "image-compressor",
    "image-resizer",
    "image-cropper",
    "image-rotator",
    "square-image-maker",
  ].includes(slug);
  const showsQuality =
    slug === "image-compressor" ||
    slug === "png-to-jpg" ||
    slug === "image-to-webp" ||
    (supportsFormatChoice &&
      (outputMime === "image/jpeg" || outputMime === "image/webp"));

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-5">
        <label className="block rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 dark:border-slate-700 dark:bg-slate-950/60">
          <span className="block font-semibold text-slate-900 dark:text-white">
            Choose an image
          </span>
          <span className="mt-1 block text-xs leading-5 text-slate-500">
            JPEG, PNG or WebP · up to 25 MB · processed on this device
          </span>
          <input
            ref={fileInput}
            type="file"
            accept={accept}
            disabled={processing}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void selectImage(file);
            }}
            className="mt-4 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-violet-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-violet-800 hover:file:bg-violet-200 dark:file:bg-violet-950 dark:file:text-violet-200"
          />
        </label>

        {source && (
          <div className="rounded-xl border border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
            <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
              {source.file.name}
            </p>
            <p className="mt-1">
              {source.width} × {source.height} px ·{" "}
              {formatFileSize(source.file.size)}
            </p>
          </div>
        )}

        {slug === "image-resizer" && (
          <div className="space-y-3">
            <p className="text-sm font-semibold">Output dimensions</p>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Width (px)
                <input
                  type="number"
                  min="1"
                  max={MAX_IMAGE_DIMENSION}
                  step="1"
                  value={width}
                  onChange={(event) => updateWidth(event.target.value)}
                  className={fieldClassName}
                />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Height (px)
                <input
                  type="number"
                  min="1"
                  max={MAX_IMAGE_DIMENSION}
                  step="1"
                  value={height}
                  onChange={(event) => updateHeight(event.target.value)}
                  className={fieldClassName}
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={keepAspect}
                onChange={(event) => setKeepAspect(event.target.checked)}
                className="accent-violet-600"
              />
              Keep aspect ratio
            </label>
          </div>
        )}

        {slug === "image-cropper" && (
          <div className="space-y-3">
            <p className="text-sm font-semibold">Crop area in source pixels</p>
            <div className="grid grid-cols-2 gap-3">
              {cropFields.map(({ label, value, update }) => (
                <label
                  key={label}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {label}
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={value}
                    onChange={(event) => update(event.target.value)}
                    className={fieldClassName}
                  />
                </label>
              ))}
            </div>
            <p className="text-xs leading-5 text-slate-500">
              The crop must fit completely inside the original image.
            </p>
          </div>
        )}

        {slug === "passport-photo-maker" && (
          <div className="space-y-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
            <div>
              <p className="text-sm font-semibold">Passport-style crop</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                35 × 45 mm at 300 DPI (413 × 531 px). Adjust the crop position
                to center the subject.
              </p>
            </div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Horizontal position: {passportFocusX}%
              <input
                type="range"
                min="0"
                max="100"
                value={passportFocusX}
                onChange={(event) =>
                  setPassportFocusX(Number(event.target.value))
                }
                className="mt-2 block w-full accent-violet-600"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Vertical position: {passportFocusY}%
              <input
                type="range"
                min="0"
                max="100"
                value={passportFocusY}
                onChange={(event) =>
                  setPassportFocusY(Number(event.target.value))
                }
                className="mt-2 block w-full accent-violet-600"
              />
            </label>
            <p className="text-[11px] leading-5 text-amber-700 dark:text-amber-300">
              Check your destination authority’s photo rules before submitting;
              requirements vary by country.
            </p>
          </div>
        )}

        {slug === "image-to-pdf" && (
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            PDF page size
            <select
              value={pdfPageSize}
              onChange={(event) => {
                const value = event.target.value;
                setPdfPageSize(
                  value === "letter" || value === "image" ? value : "a4",
                );
              }}
              className={fieldClassName}
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="image">Match image dimensions</option>
            </select>
            <span className="mt-1.5 block font-normal text-slate-500">
              The image is fitted on the page without stretching.
            </span>
          </label>
        )}

        {slug === "image-rotator" && (
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Rotation: {rotation}°
            <input
              type="range"
              min="0"
              max="359"
              step="1"
              value={rotation}
              onChange={(event) => setRotation(Number(event.target.value))}
              className="mt-2 block w-full accent-violet-600"
            />
            <span className="mt-1.5 block font-normal text-slate-500">
              The output canvas expands to include the full rotated image.
            </span>
          </label>
        )}

        {slug === "square-image-maker" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Output size (px)
                <input
                  type="number"
                  min="64"
                  max="4096"
                  step="1"
                  value={squareSize}
                  onChange={(event) =>
                    setSquareSize(Number(event.target.value))
                  }
                  className={fieldClassName}
                />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Fit method
                <select
                  value={squareMode}
                  onChange={(event) =>
                    setSquareMode(event.target.value === "pad" ? "pad" : "crop")
                  }
                  className={fieldClassName}
                >
                  <option value="crop">Crop to square</option>
                  <option value="pad">Fit with background</option>
                </select>
              </label>
            </div>
            {squareMode === "crop" ? (
              <>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Horizontal focus: {squareFocusX}%
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={squareFocusX}
                    onChange={(event) =>
                      setSquareFocusX(Number(event.target.value))
                    }
                    className="mt-2 block w-full accent-violet-600"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Vertical focus: {squareFocusY}%
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={squareFocusY}
                    onChange={(event) =>
                      setSquareFocusY(Number(event.target.value))
                    }
                    className="mt-2 block w-full accent-violet-600"
                  />
                </label>
              </>
            ) : (
              <label className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                Background color
                <input
                  type="color"
                  value={squareBackground}
                  onChange={(event) => setSquareBackground(event.target.value)}
                  className="size-9 cursor-pointer rounded-lg border border-slate-300 bg-transparent p-1 dark:border-slate-700"
                />
              </label>
            )}
          </div>
        )}

        {supportsFormatChoice && (
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Output format
            <select
              value={
                slug === "image-compressor" &&
                outputFormat !== "image/jpeg" &&
                outputFormat !== "image/webp"
                  ? "image/webp"
                  : outputFormat
              }
              onChange={(event) => {
                if (isImageFormat(event.target.value)) {
                  setOutputFormat(event.target.value);
                }
              }}
              className={fieldClassName}
            >
              {slug === "image-compressor" ? (
                <>
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPG</option>
                </>
              ) : (
                <>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG</option>
                  <option value="image/webp">WebP</option>
                </>
              )}
            </select>
          </label>
        )}

        {showsQuality && outputMime !== "image/png" && (
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Quality: {quality}%
            <input
              type="range"
              min="10"
              max="100"
              value={quality}
              onChange={(event) => setQuality(Number(event.target.value))}
              className="mt-2 block w-full accent-violet-600"
            />
          </label>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error}
          </p>
        )}
        {status && (
          <p
            role="status"
            className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          >
            {status}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void processImage()}
            disabled={!source || processing}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing && (
              <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            )}
            {processing ? "Processing locally…" : "Process image"}
          </button>
          <button
            type="button"
            onClick={resetTool}
            disabled={processing}
            className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Reset
          </button>
          {result && (
            <a
              href={result.url}
              download={result.filename}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-semibold text-violet-800 transition hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-200 dark:hover:bg-violet-900"
            >
              Download {result.filename.endsWith(".pdf") ? "PDF" : "image"}
            </a>
          )}
        </div>
      </div>

      <section aria-label="Image preview" className="min-w-0">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Preview
          </h2>
          <span className="text-[11px] text-slate-500">
            Original file is never modified
          </span>
        </div>
        <div className="grid min-h-72 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <p className="mb-2 text-xs font-semibold text-slate-500">
              Original
            </p>
            {source ? (
              <Image
                src={source.url}
                alt={`Original ${source.file.name}`}
                width={source.width}
                height={source.height}
                unoptimized
                className="max-h-64 w-full rounded-lg object-contain"
              />
            ) : (
              <div className="grid min-h-56 place-items-center text-center text-xs text-slate-400">
                Select an image to preview
              </div>
            )}
          </div>
          <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <p className="mb-2 text-xs font-semibold text-slate-500">Result</p>
            {result ? (
              result.filename.endsWith(".pdf") ? (
                <div className="grid min-h-56 place-items-center text-center">
                  <div>
                    <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-100 text-sm font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                      PDF
                    </span>
                    <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                      PDF ready
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatFileSize(result.blob.size)}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <Image
                    src={result.url}
                    alt={`Processed ${result.filename}`}
                    width={result.width ?? 800}
                    height={result.height ?? 600}
                    unoptimized
                    className="max-h-64 w-full rounded-lg object-contain"
                  />
                  <p className="mt-2 truncate text-[11px] text-slate-500">
                    {result.width} × {result.height} px ·{" "}
                    {formatFileSize(result.blob.size)}
                  </p>
                </>
              )
            ) : (
              <div className="grid min-h-56 place-items-center text-center text-xs text-slate-400">
                Process an image to see the result
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
