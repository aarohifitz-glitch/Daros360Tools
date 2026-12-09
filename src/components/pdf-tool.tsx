"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import JSZip from "jszip";
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import {
  getPdfErrorMessage,
  hasJpegSignature,
  hasPdfSignature,
  parsePageSelection,
} from "@/lib/pdf-processing";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const MAX_IMAGE_SIZE = 25 * 1024 * 1024;
const PAGE_SELECT_TOOLS = new Set([
  "split-pdf",
  "pdf-to-jpg",
  "rotate-pdf",
  "extract-pdf-pages",
  "add-page-numbers",
]);

type PdfResult = {
  blob: Blob;
  filename: string;
  description: string;
  previewImages?: { pageNumber: number; blob: Blob }[];
};

type ProcessedPdfResult = PdfResult & {
  url: string;
  previewUrls: string[];
  previewPageNumbers: number[];
};

function getPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The browser could not create a JPG preview."));
      },
      "image/jpeg",
      0.9,
    );
  });
}

function getPageDimensions(
  pageSize: string,
  imageWidth: number,
  imageHeight: number,
): [number, number] {
  if (pageSize === "a4") return [595.28, 841.89];
  if (pageSize === "letter") return [612, 792];
  return [imageWidth, imageHeight];
}

export function PdfTool({ slug }: { slug: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [filePageCounts, setFilePageCounts] = useState<number[]>([]);
  const [pageSelection, setPageSelection] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [pageSize, setPageSize] = useState("a4");
  const [rotation, setRotation] = useState(90);
  const [startNumber, setStartNumber] = useState("1");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [validating, setValidating] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);
  const resultUrls = useRef<string[]>([]);

  useEffect(() => {
    return () => resultUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function clearResult() {
    resultUrls.current.forEach((url) => URL.revokeObjectURL(url));
    resultUrls.current = [];
    setResult(null);
  }

  async function selectFiles(selected: FileList | null) {
    const chosen = Array.from(selected ?? []);
    if (!chosen.length) return;

    setValidating(true);
    setError("");
    setStatus("Validating files...");
    setFiles([]);
    setFilePageCounts([]);
    setPageCount(0);
    clearResult();

    const acceptsMultiple = slug === "merge-pdf" || slug === "jpg-to-pdf";
    if (!acceptsMultiple && chosen.length !== 1) {
      setError("Choose one file for this PDF tool.");
      setStatus("");
      setValidating(false);
      return;
    }
    if (slug === "merge-pdf" && chosen.length < 2) {
      setError("Choose at least two PDF files to merge.");
      setStatus("");
      setValidating(false);
      return;
    }

    const maxSize = slug === "jpg-to-pdf" ? MAX_IMAGE_SIZE : MAX_FILE_SIZE;
    if (chosen.some((file) => file.size > maxSize)) {
      setError(
        `Each file must be smaller than ${slug === "jpg-to-pdf" ? "25" : "50"} MB.`,
      );
      setStatus("");
      setValidating(false);
      return;
    }

    try {
      if (slug === "jpg-to-pdf") {
        for (const file of chosen) {
          const signature = new Uint8Array(
            await file.slice(0, 3).arrayBuffer(),
          );
          if (!hasJpegSignature(signature)) {
            throw new Error(
              "Please choose valid JPG or JPEG image files only.",
            );
          }
        }
      } else {
        const counts: number[] = [];
        for (const file of chosen) {
          const signature = new Uint8Array(
            await file.slice(0, 5).arrayBuffer(),
          );
          if (!hasPdfSignature(signature)) {
            throw new Error("Please choose valid PDF files only.");
          }
          const document = await PDFDocument.load(await file.arrayBuffer(), {
            updateMetadata: false,
          });
          const count = document.getPageCount();
          if (count < 1) {
            throw new Error("The PDF must contain at least one page.");
          }
          counts.push(count);
        }
        setFilePageCounts(counts);
        setPageCount(counts[0]);
      }

      setFiles(chosen);
      setPageSelection("");
      setStatus(
        slug === "jpg-to-pdf"
          ? `${chosen.length} JPG image(s) ready`
          : `${chosen.length} PDF file(s) ready`,
      );
      setValidating(false);
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message.startsWith("Please choose")
          ? caught.message
          : getPdfErrorMessage(caught),
      );
      setStatus("");
      setValidating(false);
    }
  }

  async function processFiles() {
    if (!files.length) {
      setError(
        slug === "merge-pdf"
          ? "Choose at least two PDF files."
          : "Choose a file before processing.",
      );
      return;
    }

    setError("");
    clearResult();
    setProcessing(true);
    setStatus("Processing...");

    try {
      let output: PdfResult;

      if (slug === "merge-pdf") {
        const merged = await PDFDocument.create();
        for (const file of files) {
          const source = await PDFDocument.load(await file.arrayBuffer(), {
            updateMetadata: false,
          });
          const pages = await merged.copyPages(source, source.getPageIndices());
          pages.forEach((page) => merged.addPage(page));
        }
        output = {
          blob: getPdfBlob(await merged.save({ useObjectStreams: true })),
          filename: "daros-360-tools-merged.pdf",
          description: `Merged ${files.length} PDF files.`,
        };
      } else if (slug === "jpg-to-pdf") {
        const document = await PDFDocument.create();
        for (const file of files) {
          const image = await document.embedJpg(await file.arrayBuffer());
          const [pageWidth, pageHeight] = getPageDimensions(
            pageSize,
            image.width,
            image.height,
          );
          const margin = pageSize === "image" ? 0 : 28;
          const scale = Math.min(
            (pageWidth - margin * 2) / image.width,
            (pageHeight - margin * 2) / image.height,
          );
          const width = image.width * scale;
          const height = image.height * scale;
          const page = document.addPage([pageWidth, pageHeight]);
          page.drawImage(image, {
            x: (pageWidth - width) / 2,
            y: (pageHeight - height) / 2,
            width,
            height,
          });
        }
        output = {
          blob: getPdfBlob(await document.save({ useObjectStreams: true })),
          filename: "daros-360-tools-jpg-images.pdf",
          description: `Created a ${pageSize === "image" ? "image-sized" : pageSize.toUpperCase()} PDF with ${files.length} page(s).`,
        };
      } else {
        const document = await PDFDocument.load(await files[0].arrayBuffer(), {
          updateMetadata: false,
        });
        const selectedPages = PAGE_SELECT_TOOLS.has(slug)
          ? parsePageSelection(pageSelection, document.getPageCount())
          : document.getPageIndices();

        if (slug === "split-pdf") {
          const zip = new JSZip();
          for (let index = 0; index < selectedPages.length; index += 1) {
            setStatus(
              `Preparing page ${index + 1} of ${selectedPages.length}...`,
            );
            const splitDocument = await PDFDocument.create();
            const [page] = await splitDocument.copyPages(document, [
              selectedPages[index],
            ]);
            splitDocument.addPage(page);
            zip.file(
              `page-${String(selectedPages[index] + 1).padStart(3, "0")}.pdf`,
              await splitDocument.save({ useObjectStreams: true }),
            );
          }
          const blob = await zip.generateAsync({
            type: "blob",
            mimeType: "application/zip",
          });
          output = {
            blob,
            filename: "daros-360-tools-split-pages.zip",
            description: `Created ${selectedPages.length} single-page PDFs.`,
          };
        } else if (slug === "extract-pdf-pages") {
          const extracted = await PDFDocument.create();
          const pages = await extracted.copyPages(document, selectedPages);
          pages.forEach((page) => extracted.addPage(page));
          output = {
            blob: getPdfBlob(await extracted.save({ useObjectStreams: true })),
            filename: "daros-360-tools-extracted-pages.pdf",
            description: `Extracted ${selectedPages.length} page(s) into one PDF.`,
          };
        } else if (slug === "compress-pdf") {
          const compressed = await document.save({ useObjectStreams: true });
          output = {
            blob: getPdfBlob(compressed),
            filename: "daros-360-tools-optimized.pdf",
            description: `Re-saved with PDF object streams (${formatSize(files[0].size)} input, ${formatSize(compressed.byteLength)} output). PDF-lib does not recompress embedded images, so the file may not become smaller.`,
          };
        } else if (slug === "rotate-pdf") {
          const selected = new Set(selectedPages);
          document.getPages().forEach((page, index) => {
            if (selected.has(index)) {
              const nextAngle =
                (page.getRotation().angle + rotation + 360) % 360;
              page.setRotation(degrees(nextAngle));
            }
          });
          output = {
            blob: getPdfBlob(await document.save({ useObjectStreams: true })),
            filename: "daros-360-tools-rotated.pdf",
            description: `Rotated ${selectedPages.length} page(s) by ${rotation}°.`,
          };
        } else if (slug === "add-page-numbers") {
          const firstNumber = Number(startNumber);
          if (
            !Number.isSafeInteger(firstNumber) ||
            firstNumber < 1 ||
            firstNumber > 99999
          ) {
            throw new Error(
              "Starting page number must be between 1 and 99999.",
            );
          }
          const font = await document.embedFont(StandardFonts.Helvetica);
          const selected = new Set(selectedPages);
          document.getPages().forEach((page, index) => {
            if (!selected.has(index)) return;
            const label = String(firstNumber + selectedPages.indexOf(index));
            const { width } = page.getSize();
            const textWidth = font.widthOfTextAtSize(label, 10);
            page.drawText(label, {
              x: (width - textWidth) / 2,
              y: 18,
              size: 10,
              font,
              color: rgb(0.25, 0.25, 0.3),
            });
          });
          output = {
            blob: getPdfBlob(await document.save({ useObjectStreams: true })),
            filename: "daros-360-tools-numbered.pdf",
            description: `Added page numbers to ${selectedPages.length} page(s), starting at ${firstNumber}.`,
          };
        } else if (slug === "pdf-to-jpg") {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url,
          ).toString();
          const loadingTask = pdfjs.getDocument({
            data: await files[0].arrayBuffer(),
            isEvalSupported: false,
          });
          const pdf = await loadingTask.promise;
          const zip = new JSZip();
          const previews: { pageNumber: number; blob: Blob }[] = [];
          try {
            for (let index = 0; index < selectedPages.length; index += 1) {
              const pageNumber = selectedPages[index] + 1;
              setStatus(
                `Rendering page ${index + 1} of ${selectedPages.length}...`,
              );
              const page = await pdf.getPage(pageNumber);
              const baseViewport = page.getViewport({ scale: 1 });
              const scale = Math.min(
                1.5,
                Math.sqrt(
                  12_000_000 / (baseViewport.width * baseViewport.height),
                ),
              );
              const viewport = page.getViewport({ scale });
              const canvas = window.document.createElement("canvas");
              canvas.width = Math.ceil(viewport.width);
              canvas.height = Math.ceil(viewport.height);
              const blob = await (async () => {
                await page.render({ canvas, viewport, background: "#ffffff" })
                  .promise;
                return canvasToJpeg(canvas);
              })();
              zip.file(`page-${String(pageNumber).padStart(3, "0")}.jpg`, blob);
              previews.push({ pageNumber, blob });
              canvas.width = 0;
              canvas.height = 0;
            }
          } finally {
            await pdf.destroy();
          }
          output = {
            blob: await zip.generateAsync({
              type: "blob",
              mimeType: "application/zip",
            }),
            filename: "daros-360-tools-pages-jpg.zip",
            description: `Rendered ${previews.length} page(s) as JPG images.`,
            previewImages: previews,
          };
        } else {
          throw new Error("This PDF tool is not available.");
        }
      }

      const url = URL.createObjectURL(output.blob);
      const previewUrls = (output.previewImages ?? []).map((image) =>
        URL.createObjectURL(image.blob),
      );
      resultUrls.current = [url, ...previewUrls];
      setResult({
        ...output,
        url,
        previewUrls,
        previewPageNumbers: (output.previewImages ?? []).map(
          (image) => image.pageNumber,
        ),
      });
      setStatus("Ready to download");
    } catch (caught) {
      setError(getPdfErrorMessage(caught));
      setStatus("");
    } finally {
      setProcessing(false);
    }
  }

  const isImageTool = slug === "jpg-to-pdf";
  const supportsPageSelection = PAGE_SELECT_TOOLS.has(slug);
  const fileLabel = isImageTool
    ? "Choose JPG images"
    : slug === "merge-pdf"
      ? "Choose PDF files to merge"
      : "Choose a PDF file";
  const accept = isImageTool ? "image/jpeg,.jpg,.jpeg" : "application/pdf,.pdf";

  return (
    <div className="space-y-5" aria-busy={validating || processing}>
      <label className="block rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
        <span className="block font-semibold">{fileLabel}</span>
        <span className="mt-1 block text-sm text-slate-500">
          Files are processed locally in your browser. Maximum{" "}
          {isImageTool ? "25 MB per image" : "50 MB per PDF"}.
        </span>
        <input
          type="file"
          accept={accept}
          multiple={slug === "merge-pdf" || isImageTool}
          disabled={processing || validating}
          onChange={(event) => {
            void selectFiles(event.target.files);
            event.currentTarget.value = "";
          }}
          className="mt-4 block w-full text-sm"
        />
      </label>

      {files.length > 0 && (
        <ul className="space-y-2" aria-label="Selected files">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.lastModified}-${index}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-4 py-3 text-sm dark:bg-slate-950"
            >
              <span className="min-w-0 flex-1 truncate font-medium">
                {file.name}
              </span>
              <span className="text-slate-500">
                {isImageTool
                  ? formatSize(file.size)
                  : `${filePageCounts[index] ?? 0} pages · ${formatSize(file.size)}`}
              </span>
              {slug === "merge-pdf" && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${file.name} up`}
                    disabled={index === 0 || processing || validating}
                    onClick={() => {
                      setFiles((current) => {
                        const next = [...current];
                        [next[index - 1], next[index]] = [
                          next[index],
                          next[index - 1],
                        ];
                        return next;
                      });
                      setFilePageCounts((current) => {
                        const next = [...current];
                        [next[index - 1], next[index]] = [
                          next[index],
                          next[index - 1],
                        ];
                        return next;
                      });
                    }}
                    className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40 dark:border-slate-700"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${file.name} down`}
                    disabled={
                      index === files.length - 1 || processing || validating
                    }
                    onClick={() => {
                      setFiles((current) => {
                        const next = [...current];
                        [next[index], next[index + 1]] = [
                          next[index + 1],
                          next[index],
                        ];
                        return next;
                      });
                      setFilePageCounts((current) => {
                        const next = [...current];
                        [next[index], next[index + 1]] = [
                          next[index + 1],
                          next[index],
                        ];
                        return next;
                      });
                    }}
                    className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40 dark:border-slate-700"
                  >
                    ↓
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {supportsPageSelection && files.length > 0 && (
        <label className="block text-sm font-semibold">
          Pages to process
          <input
            type="text"
            value={pageSelection}
            onChange={(event) => setPageSelection(event.target.value)}
            placeholder={
              pageCount >= 3
                ? `1, 2-${pageCount} (blank selects all ${pageCount})`
                : `1 (blank selects all ${pageCount})`
            }
            disabled={processing || validating}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal dark:border-slate-700 dark:bg-slate-950"
          />
          <span className="mt-1 block font-normal text-slate-500">
            {pageCount} page(s) detected. Use page numbers and ranges; leave
            blank to process all pages.
          </span>
        </label>
      )}

      {isImageTool && files.length > 0 && (
        <label className="block text-sm font-semibold">
          PDF page size
          <select
            value={pageSize}
            onChange={(event) => setPageSize(event.target.value)}
            disabled={processing || validating}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
            <option value="image">Fit page to image</option>
          </select>
        </label>
      )}

      {slug === "rotate-pdf" && files.length > 0 && (
        <label className="block text-sm font-semibold">
          Rotation
          <select
            value={rotation}
            onChange={(event) => setRotation(Number(event.target.value))}
            disabled={processing || validating}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
          >
            <option value={90}>90° clockwise</option>
            <option value={180}>180°</option>
            <option value={270}>270° clockwise</option>
          </select>
        </label>
      )}

      {slug === "add-page-numbers" && files.length > 0 && (
        <label className="block text-sm font-semibold">
          Starting number
          <input
            type="number"
            min="1"
            max="99999"
            value={startNumber}
            onChange={(event) => setStartNumber(event.target.value)}
            disabled={processing || validating}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700 dark:bg-slate-950"
          />
        </label>
      )}

      {slug === "compress-pdf" && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          This tool rewrites PDF structure using object streams. It does not
          recompress embedded images, so the output may not be smaller.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void processFiles()}
          disabled={processing || validating}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
        >
          {processing ? status || "Processing..." : "Process PDF"}
        </button>
        {status && !processing && (
          <span role="status" className="text-sm text-slate-500">
            {status}
          </span>
        )}
      </div>

      {result && (
        <section
          aria-label="Processed file"
          className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">{result.filename}</h3>
              <p className="text-sm text-slate-500">{result.description}</p>
            </div>
            {result.url && (
              <a
                href={result.url}
                download={result.filename}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Download {result.filename.endsWith(".zip") ? "ZIP" : "PDF"}
              </a>
            )}
          </div>

          {result.blob.type === "application/pdf" && result.url && (
            <iframe
              title="Processed PDF preview"
              src={result.url}
              className="h-96 w-full rounded-lg border border-slate-200 dark:border-slate-700"
            />
          )}

          {result.previewUrls.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {result.previewUrls.slice(0, 6).map((url, index) => (
                <figure key={url} className="w-28">
                  <Image
                    src={url}
                    alt={`Converted page ${result.previewPageNumbers[index]} preview`}
                    width={112}
                    height={140}
                    unoptimized
                    className="aspect-[3/4] w-full rounded border border-slate-200 object-contain dark:border-slate-700"
                  />
                  <figcaption className="mt-1 text-center text-xs text-slate-500">
                    Page {result.previewPageNumbers[index]}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
