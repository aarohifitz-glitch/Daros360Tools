"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import type { editor } from "monaco-editor";
import type { Monaco, OnMount } from "@monaco-editor/react";
import { ExpandableJsonTree } from "./json-tree";
import {
  compareJsonValues,
  jsonToCsv,
  jsonToXml,
  parseJsonInput,
  queryJsonPath,
  toPrettyJson,
  type JsonParseResult,
} from "@/lib/json-viewer";

const JsonEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="grid h-[360px] place-items-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-950"
    >
      Loading JSON editor…
    </div>
  ),
});

const defaultJson = `{
  "name": "Daros 360 Tools",
  "active": true,
  "version": 1,
  "settings": {
    "indent": "2 spaces",
    "theme": null
  },
  "users": [
    { "id": 1, "name": "Ada" },
    { "id": 2, "name": "Lin" }
  ]
}`;
const defaultComparison = `{
  "name": "Daros 360 Tools",
  "active": true,
  "version": 2,
  "settings": {
    "indent": "4 spaces",
    "theme": null
  },
  "users": [
    { "id": 1, "name": "Ada" },
    { "id": 3, "name": "Grace" }
  ]
}`;
const maximumFileBytes = 10 * 1024 * 1024;
const searchLimit = 2000;

type Indentation = "2" | "4" | "tab";
type JsonToolTab = "tree" | "compare" | "jsonpath" | "convert";
type TextMatch = { start: number; end: number };

export function JsonViewer() {
  const [source, setSource] = useState(defaultJson);
  const [validatedSource, setValidatedSource] = useState(defaultJson);
  const [indentation, setIndentation] = useState<Indentation>("2");
  const [activeTab, setActiveTab] = useState<JsonToolTab>("tree");
  const [search, setSearch] = useState("");
  const [activeMatch, setActiveMatch] = useState(0);
  const [expandedAll, setExpandedAll] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState<Record<string, boolean>>({
    $: true,
  });
  const [compareSource, setCompareSource] = useState(defaultComparison);
  const [jsonPath, setJsonPath] = useState("$.users[*].name");
  const [jsonPathHasRun, setJsonPathHasRun] = useState(false);
  const [conversion, setConversion] = useState<"csv" | "xml" | null>(null);
  const [conversionOutput, setConversionOutput] = useState("");
  const [conversionError, setConversionError] = useState("");
  const [operationError, setOperationError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [editorReady, setEditorReady] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [fileName, setFileName] = useState("");
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const decorationIdsRef = useRef<string[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => setValidatedSource(source), 180);
    return () => window.clearTimeout(timer);
  }, [source]);

  useEffect(() => {
    const updateTheme = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const validation = useMemo(
    () => parseJsonInput(validatedSource),
    [validatedSource],
  );
  const currentValidation =
    source === validatedSource
      ? validation
      : ({ status: "empty", message: "Validating JSON…" } as const);
  const searchMatches = useMemo(
    () => findTextMatches(source, search),
    [source, search],
  );
  const selectedMatchIndex = searchMatches.length
    ? activeMatch % searchMatches.length
    : 0;

  const onEditorMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setEditorReady(true);
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model) return;
    const markers =
      source === validatedSource &&
      validation.status === "invalid" &&
      validation.line &&
      validation.column
        ? [
            {
              severity: monaco.MarkerSeverity.Error,
              message: validation.message,
              startLineNumber: validation.line,
              startColumn: validation.column,
              endLineNumber: validation.line,
              endColumn: validation.column + 1,
            },
          ]
        : [];
    monaco.editor.setModelMarkers(model, "daros-json-validation", markers);
  }, [source, validatedSource, validation]);

  useEffect(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model || !editorReady) return;

    const matches = searchMatches.slice(0, searchLimit);
    const decorations = matches.map((match, index) => {
      const start = model.getPositionAt(match.start);
      const end = model.getPositionAt(match.end);
      return {
        range: {
          startLineNumber: start.lineNumber,
          startColumn: start.column,
          endLineNumber: end.lineNumber,
          endColumn: end.column,
        },
        options: {
          inlineClassName:
            index === selectedMatchIndex
              ? "json-search-match-current"
              : "json-search-match",
        },
      };
    });
    decorationIdsRef.current = editor.deltaDecorations(
      decorationIdsRef.current,
      decorations,
    );
  }, [editorReady, searchMatches, selectedMatchIndex]);

  const parsedValue =
    validation.status === "valid" && source === validatedSource
      ? validation.value
      : undefined;
  const hasParsedValue =
    validation.status === "valid" && source === validatedSource;
  const compareValidation = useMemo(
    () => parseJsonInput(compareSource),
    [compareSource],
  );
  const differences = useMemo(
    () =>
      hasParsedValue && compareValidation.status === "valid"
        ? compareJsonValues(parsedValue, compareValidation.value)
        : [],
    [compareValidation, hasParsedValue, parsedValue],
  );
  const jsonPathOutcome = useMemo(() => {
    if (!jsonPathHasRun || !hasParsedValue || !jsonPath.trim()) {
      return { results: [], error: "" };
    }
    try {
      return { results: queryJsonPath(parsedValue, jsonPath), error: "" };
    } catch (error) {
      return {
        results: [],
        error:
          error instanceof Error
            ? error.message
            : "The JSONPath query is invalid.",
      };
    }
  }, [hasParsedValue, jsonPath, jsonPathHasRun, parsedValue]);

  function updateSource(value: string) {
    setSource(value);
    setOperationError("");
    setFeedback("");
    setConversion(null);
    setConversionOutput("");
    setConversionError("");
  }

  function formatSource(mode: "pretty" | "minify") {
    const result = parseJsonInput(source);
    if (result.status !== "valid") {
      setOperationError(result.message);
      return;
    }
    const indent = indentation === "tab" ? "\t" : Number(indentation);
    updateSource(
      mode === "pretty"
        ? toPrettyJson(result.value, indent)
        : JSON.stringify(result.value),
    );
    setFeedback(mode === "pretty" ? "JSON formatted." : "JSON minified.");
  }

  function reset() {
    updateSource(defaultJson);
    setIndentation("2");
    setSearch("");
    setActiveMatch(0);
    setExpandedAll(false);
    setExpandedPaths({ $: true });
    setFileName("");
    setOperationError("");
    setFeedback("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function clear() {
    updateSource("");
    setValidatedSource("");
    setFileName("");
    setExpandedAll(false);
    setExpandedPaths({});
    setOperationError("");
    setFeedback("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function loadFile(file: File) {
    if (file.size > maximumFileBytes) {
      setOperationError("Choose a JSON file smaller than 10 MB.");
      return;
    }
    if (
      !file.name.toLocaleLowerCase().endsWith(".json") &&
      file.type !== "application/json" &&
      file.type !== "text/json"
    ) {
      setOperationError("Choose a .json file.");
      return;
    }
    try {
      updateSource(await file.text());
      setFileName(file.name);
      setOperationError("");
      setFeedback(`${file.name} loaded locally.`);
    } catch {
      setOperationError("The selected file could not be read.");
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (file) void loadFile(file);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void loadFile(file);
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setOperationError("");
      setFeedback(`${label} copied.`);
    } catch {
      setOperationError(
        "Clipboard access failed. Select the text and copy it manually.",
      );
    }
  }

  function download(value: string, name: string, mimeType: string) {
    const url = URL.createObjectURL(new Blob([value], { type: mimeType }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback(`${name} downloaded.`);
  }

  function copyTreeValue(value: unknown, path: string) {
    try {
      void copy(JSON.stringify(value, null, 2), `Value at ${path}`);
    } catch {
      setOperationError(`The value at ${path} could not be serialized.`);
    }
  }

  function navigateSearch(direction: -1 | 1) {
    if (!searchMatches.length) return;
    const nextIndex =
      (activeMatch + direction + searchMatches.length) % searchMatches.length;
    setActiveMatch(nextIndex);
    const model = editorRef.current?.getModel();
    const match = searchMatches[nextIndex];
    if (!model || !match) return;
    const start = model.getPositionAt(match.start);
    const end = model.getPositionAt(match.end);
    editorRef.current?.setSelection({
      startLineNumber: start.lineNumber,
      startColumn: start.column,
      endLineNumber: end.lineNumber,
      endColumn: end.column,
    });
    editorRef.current?.revealLineInCenter(start.lineNumber);
    editorRef.current?.focus();
  }

  function toggleExpanded(path: string, expanded: boolean) {
    setExpandedPaths((current) => ({ ...current, [path]: expanded }));
  }

  function convertJson(format: "csv" | "xml") {
    if (!hasParsedValue) {
      setConversionError("Enter valid JSON before converting.");
      return;
    }
    try {
      const output =
        format === "csv" ? jsonToCsv(parsedValue) : jsonToXml(parsedValue);
      setConversion(format);
      setConversionOutput(output);
      setConversionError("");
    } catch (error) {
      setConversionError(
        error instanceof Error ? error.message : "Conversion failed.",
      );
    }
  }

  function runJsonPath() {
    setJsonPathHasRun(true);
  }

  return (
    <section className="space-y-5" aria-label="JSON Viewer and Formatter">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="json-indent">
            Indentation
          </label>
          <select
            id="json-indent"
            value={indentation}
            onChange={(event) =>
              setIndentation(event.target.value as Indentation)
            }
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tabs</option>
          </select>
          <ActionButton onClick={() => formatSource("pretty")}>
            Pretty Print
          </ActionButton>
          <ActionButton onClick={() => formatSource("minify")}>
            Minify
          </ActionButton>
          <ActionButton
            onClick={() => {
              const result = parseJsonInput(source);
              if (result.status !== "valid") {
                setOperationError(result.message);
                return;
              }
              void copy(
                toPrettyJson(
                  result.value,
                  indentation === "tab" ? "\t" : Number(indentation),
                ),
                "Formatted JSON",
              );
            }}
          >
            Copy JSON
          </ActionButton>
          <ActionButton
            onClick={() => {
              const result = parseJsonInput(source);
              if (result.status !== "valid") {
                setOperationError(result.message);
                return;
              }
              download(
                toPrettyJson(
                  result.value,
                  indentation === "tab" ? "\t" : Number(indentation),
                ),
                "formatted.json",
                "application/json",
              );
            }}
          >
            Download JSON
          </ActionButton>
          <ActionButton onClick={clear}>Clear</ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Runs locally · {source.length.toLocaleString("en-US")} characters
          {fileName ? ` · ${fileName}` : ""}
        </p>
      </div>

      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) setIsDragging(false);
        }}
        onDrop={onDrop}
        className={`overflow-hidden rounded-2xl border ${
          isDragging
            ? "border-blue-500 ring-2 ring-blue-500/30"
            : "border-slate-200 dark:border-slate-700"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-2 rounded-full bg-blue-500" />
            <span className="text-sm font-semibold">JSON Editor</span>
            <span className="hidden text-xs text-slate-500 sm:inline">
              Syntax highlighting · line numbers · auto-indent
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="json-file"
              className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-white dark:border-slate-700 dark:hover:bg-slate-900"
            >
              Upload .json
            </label>
            <input
              ref={fileInputRef}
              id="json-file"
              type="file"
              accept=".json,application/json,text/json"
              onChange={onFileChange}
              className="sr-only"
            />
          </div>
        </div>
        <div className="relative">
          {isDragging && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-blue-50/95 text-sm font-semibold text-blue-800 dark:bg-slate-900/95 dark:text-blue-200">
              Drop a JSON file to load it locally
            </div>
          )}
          <JsonEditor
            height="min(52vh, 480px)"
            language="json"
            theme={isDark ? "vs-dark" : "light"}
            value={source}
            onChange={(value) => updateSource(value ?? "")}
            onMount={onEditorMount}
            options={{
              automaticLayout: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              lineNumbers: "on",
              tabSize: indentation === "tab" ? 4 : Number(indentation),
              insertSpaces: indentation !== "tab",
              detectIndentation: false,
              formatOnPaste: true,
              formatOnType: true,
              wordWrap: "on",
              fontSize: 13,
              padding: { top: 14, bottom: 14 },
              bracketPairColorization: { enabled: true },
              ariaLabel: "JSON code editor",
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 sm:px-4">
          <ValidationStatus
            result={currentValidation}
            validating={source !== validatedSource}
          />
          {validation.status === "invalid" && validation.line ? (
            <span className="text-rose-700 dark:text-rose-300">
              Line {validation.line}, column {validation.column}
            </span>
          ) : null}
          <span className="text-slate-500 dark:text-slate-400">
            Drop a file here · Maximum file size 10 MB
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="json-search">
            Search keys and values
          </label>
          <input
            id="json-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setActiveMatch(0);
            }}
            placeholder="Search keys and values…"
            className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <span
            className="min-w-24 text-xs text-slate-500 dark:text-slate-400"
            aria-live="polite"
          >
            {search
              ? `${searchMatches.length}${searchMatches.length === searchLimit ? "+" : ""} matches`
              : "Search in editor"}
          </span>
          <ActionButton
            onClick={() => navigateSearch(-1)}
            disabled={!searchMatches.length}
            aria-label="Previous search result"
          >
            Previous
          </ActionButton>
          <ActionButton
            onClick={() => navigateSearch(1)}
            disabled={!searchMatches.length}
            aria-label="Next search result"
          >
            Next
          </ActionButton>
          <span className="min-w-12 text-right text-xs text-slate-500">
            {searchMatches.length
              ? `${selectedMatchIndex + 1} / ${searchMatches.length}`
              : ""}
          </span>
        </div>
        {searchMatches.length === searchLimit && (
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Showing the first {searchLimit.toLocaleString("en-US")} search
            matches or more.
          </p>
        )}
      </div>

      <div className="border-b border-slate-200 dark:border-slate-700">
        <div
          role="tablist"
          aria-label="JSON tools"
          className="flex gap-1 overflow-x-auto"
        >
          <TabButton id="tree" active={activeTab} onSelect={setActiveTab}>
            Tree Viewer
          </TabButton>
          <TabButton id="compare" active={activeTab} onSelect={setActiveTab}>
            Compare
          </TabButton>
          <TabButton id="jsonpath" active={activeTab} onSelect={setActiveTab}>
            JSONPath
          </TabButton>
          <TabButton id="convert" active={activeTab} onSelect={setActiveTab}>
            Convert
          </TabButton>
        </div>
      </div>

      {activeTab === "tree" && (
        <section
          role="tabpanel"
          aria-label="JSON tree viewer"
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">Interactive JSON tree</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Expand objects and arrays; copy any node or value.
              </p>
            </div>
            <div className="flex gap-2">
              <ActionButton
                onClick={() => {
                  setExpandedAll(true);
                  setExpandedPaths({});
                }}
                disabled={!hasParsedValue}
              >
                Expand All
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setExpandedAll(false);
                  setExpandedPaths({});
                }}
                disabled={!hasParsedValue}
              >
                Collapse All
              </ActionButton>
            </div>
          </div>
          {hasParsedValue ? (
            <ExpandableJsonTree
              value={parsedValue}
              searchQuery={search}
              expandedAll={expandedAll}
              expandedPaths={expandedPaths}
              onToggle={toggleExpanded}
              onCopy={copyTreeValue}
            />
          ) : (
            <EmptyPanel>
              Enter valid JSON to view its object and array structure.
            </EmptyPanel>
          )}
        </section>
      )}

      {activeTab === "compare" && (
        <section
          role="tabpanel"
          aria-label="Compare JSON documents"
          className="space-y-4"
        >
          <div className="grid gap-3 md:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-2 block text-sm font-semibold">
                Current JSON
              </label>
              <pre className="max-h-52 min-h-32 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950">
                {source || "Empty"}
              </pre>
            </div>
            <div className="min-w-0">
              <label
                className="mb-2 block text-sm font-semibold"
                htmlFor="json-compare-input"
              >
                Compare with
              </label>
              <textarea
                id="json-compare-input"
                value={compareSource}
                onChange={(event) => setCompareSource(event.target.value)}
                spellCheck={false}
                className="min-h-32 max-h-52 w-full resize-y rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          {compareValidation.status === "invalid" ? (
            <p
              role="alert"
              className="text-sm text-rose-700 dark:text-rose-300"
            >
              Comparison JSON: {compareValidation.message}
            </p>
          ) : compareValidation.status === "empty" ? (
            <p role="status" className="text-sm text-slate-500">
              Enter a second JSON document to compare.
            </p>
          ) : !hasParsedValue ? (
            <p role="status" className="text-sm text-slate-500">
              Enter valid JSON in the editor to compare documents.
            </p>
          ) : differences.length ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold">
                {differences.length} difference
                {differences.length === 1 ? "" : "s"}
                {differences.length === 500 ? " (showing first 500)" : ""}
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                {differences.map((difference) => (
                  <div
                    key={difference.path}
                    className="grid min-w-0 gap-2 border-b border-slate-200 p-3 last:border-b-0 md:grid-cols-[minmax(8rem,0.7fr)_minmax(0,1fr)_minmax(0,1fr)] dark:border-slate-700"
                  >
                    <code className="break-all text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {difference.path}
                    </code>
                    <DifferenceValue value={difference.left} />
                    <DifferenceValue value={difference.right} />
                  </div>
                ))}
              </div>
            </div>
          ) : hasParsedValue ? (
            <p
              role="status"
              className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              The JSON documents are identical.
            </p>
          ) : null}
        </section>
      )}

      {activeTab === "jsonpath" && (
        <section
          role="tabpanel"
          aria-label="JSONPath explorer"
          className="space-y-3"
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="json-path">
              JSONPath query
            </label>
            <input
              id="json-path"
              value={jsonPath}
              onChange={(event) => {
                setJsonPath(event.target.value);
                setJsonPathHasRun(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") runJsonPath();
              }}
              placeholder="$.users[*].name"
              className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <ActionButton
              onClick={runJsonPath}
              disabled={!hasParsedValue || !jsonPath.trim()}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              Run query
            </ActionButton>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Supports root selectors, dot and quoted properties, array indexes,
            and wildcards: <code>$.users[*].name</code> or{" "}
            <code>$[&quot;settings&quot;]</code>.
          </p>
          {jsonPathOutcome.error ? (
            <p
              role="alert"
              className="text-sm text-rose-700 dark:text-rose-300"
            >
              {jsonPathOutcome.error}
            </p>
          ) : null}
          {jsonPathHasRun && !jsonPathOutcome.error && hasParsedValue ? (
            jsonPathOutcome.results.length ? (
              <div className="space-y-2">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {jsonPathOutcome.results.length} result
                  {jsonPathOutcome.results.length === 1 ? "" : "s"}
                </p>
                {jsonPathOutcome.results.map((result) => (
                  <div
                    key={result.path}
                    className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[minmax(10rem,0.35fr)_minmax(0,1fr)] dark:border-slate-700"
                  >
                    <code className="break-all text-xs text-violet-700 dark:text-violet-300">
                      {result.path}
                    </code>
                    <pre className="overflow-auto whitespace-pre-wrap break-all font-mono text-xs">
                      {JSON.stringify(result.value, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyPanel>No values matched this JSONPath query.</EmptyPanel>
            )
          ) : null}
        </section>
      )}

      {activeTab === "convert" && (
        <section
          role="tabpanel"
          aria-label="Convert JSON"
          className="space-y-3"
        >
          <div className="flex flex-wrap gap-2">
            <ActionButton
              onClick={() => convertJson("csv")}
              disabled={!hasParsedValue}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              JSON to CSV
            </ActionButton>
            <ActionButton
              onClick={() => convertJson("xml")}
              disabled={!hasParsedValue}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              JSON to XML
            </ActionButton>
            {conversion && conversionOutput && (
              <>
                <ActionButton
                  onClick={() =>
                    void copy(conversionOutput, conversion.toUpperCase())
                  }
                >
                  Copy {conversion.toUpperCase()}
                </ActionButton>
                <ActionButton
                  onClick={() =>
                    download(
                      conversionOutput,
                      `converted.${conversion}`,
                      conversion === "csv" ? "text/csv" : "application/xml",
                    )
                  }
                >
                  Download {conversion.toUpperCase()}
                </ActionButton>
              </>
            )}
          </div>
          {conversionError ? (
            <p
              role="alert"
              className="text-sm text-rose-700 dark:text-rose-300"
            >
              {conversionError}
            </p>
          ) : null}
          {conversionOutput ? (
            <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-all rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs dark:border-slate-700 dark:bg-slate-950">
              {conversionOutput}
            </pre>
          ) : (
            <EmptyPanel>
              Convert the current JSON to a downloadable CSV or XML document.
            </EmptyPanel>
          )}
        </section>
      )}

      {(operationError || feedback) && (
        <div aria-live="polite">
          {operationError ? (
            <p
              role="alert"
              className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {operationError}
            </p>
          ) : (
            <p
              role="status"
              className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              {feedback}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function ActionButton({
  children,
  onClick,
  disabled = false,
  className = "",
  ...props
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`min-h-9 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-violet-400 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function ValidationStatus({
  result,
  validating,
}: {
  result: JsonParseResult;
  validating: boolean;
}) {
  if (validating) {
    return <span className="text-slate-500">Validating JSON…</span>;
  }
  if (result.status === "valid") {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
        <span aria-hidden="true">✓</span> Valid JSON
      </span>
    );
  }
  if (result.status === "empty") {
    return <span className="text-slate-500">{result.message}</span>;
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-rose-700 dark:text-rose-300">
      <span aria-hidden="true">!</span>
      <span className="truncate" title={result.message}>
        {result.message}
      </span>
    </span>
  );
}

function TabButton({
  id,
  active,
  onSelect,
  children,
}: {
  id: JsonToolTab;
  active: JsonToolTab;
  onSelect: (tab: JsonToolTab) => void;
  children: React.ReactNode;
}) {
  const isActive = id === active;
  return (
    <button
      type="button"
      id={`json-tab-${id}`}
      role="tab"
      aria-selected={isActive}
      onClick={() => onSelect(id)}
      className={`min-h-10 shrink-0 border-b-2 px-4 text-sm font-semibold transition ${
        isActive
          ? "border-blue-600 text-blue-700 dark:text-blue-300"
          : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyPanel({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
      {children}
    </p>
  );
}

function DifferenceValue({ value }: { value: unknown }) {
  return (
    <pre className="min-w-0 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-rose-50 p-2 font-mono text-xs dark:bg-rose-950/30">
      {value === undefined ? "(missing)" : JSON.stringify(value, null, 2)}
    </pre>
  );
}

function findTextMatches(source: string, query: string): TextMatch[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return [];
  const normalizedSource = source.toLocaleLowerCase();
  const matches: TextMatch[] = [];
  let start = 0;
  while (matches.length < searchLimit && start < normalizedSource.length) {
    const index = normalizedSource.indexOf(normalizedQuery, start);
    if (index < 0) break;
    matches.push({ start: index, end: index + normalizedQuery.length });
    start = index + Math.max(1, normalizedQuery.length);
  }
  return matches;
}
