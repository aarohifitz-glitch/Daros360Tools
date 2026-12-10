"use client";

import type { ReactNode } from "react";

type TreeNodeProps = {
  label: string;
  path: string;
  value: unknown;
  level: number;
  isRoot?: boolean;
  expandedAll: boolean;
  expandedPaths: Record<string, boolean>;
  searchQuery: string;
  onToggle: (path: string, expanded: boolean) => void;
  onCopy: (value: unknown, path: string) => void;
};

type RenderedNode = {
  element: ReactNode;
  count: number;
  truncated: boolean;
};

const maximumNodes = 3000;
const maximumDepth = 80;

export function ExpandableJsonTree({
  value,
  searchQuery,
  expandedAll,
  expandedPaths,
  onToggle,
  onCopy,
}: {
  value: unknown;
  searchQuery: string;
  expandedAll: boolean;
  expandedPaths: Record<string, boolean>;
  onToggle: (path: string, expanded: boolean) => void;
  onCopy: (value: unknown, path: string) => void;
}) {
  const tree = buildTreeNode({
    label: "$",
    path: "$",
    value,
    level: 0,
    isRoot: true,
    expandedAll,
    expandedPaths,
    searchQuery,
    onToggle,
    onCopy,
    remaining: maximumNodes,
  });

  return (
    <div
      role="tree"
      aria-label="JSON structure"
      className="overflow-auto rounded-xl border border-slate-200 bg-white p-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-950 sm:p-4"
    >
      {tree.element}
    </div>
  );
}

function buildTreeNode({
  label,
  path,
  value,
  level,
  isRoot = false,
  expandedAll,
  expandedPaths,
  searchQuery,
  onToggle,
  onCopy,
  remaining,
}: TreeNodeProps & { remaining: number }): RenderedNode {
  if (remaining <= 0 || level > maximumDepth) {
    return {
      element: (
        <p className="py-2 text-xs text-amber-700 dark:text-amber-300">
          Tree display is limited to 3,000 nodes or 80 levels. Use search or
          JSONPath to inspect more.
        </p>
      ),
      count: 0,
      truncated: true,
    };
  }

  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === "object" && !isArray;
  const isContainer = isArray || isObject;
  const objectKeys = isObject
    ? Object.keys(value as Record<string, unknown>)
    : [];
  const childCount = isArray ? value.length : objectKeys.length;
  const expanded = expandedPaths[path] ?? (isRoot || expandedAll);
  const typeName = isArray
    ? "array"
    : isObject
      ? "object"
      : value === null
        ? "null"
        : typeof value;
  const preview = isArray ? "[…]" : isObject ? "{…}" : formatPrimitive(value);
  let renderedCount = 1;
  let truncated = false;
  const children: ReactNode[] = [];

  if (isContainer && expanded) {
    for (let index = 0; index < childCount; index += 1) {
      if (renderedCount >= remaining) {
        truncated = true;
        break;
      }
      const key = isArray ? String(index) : objectKeys[index];
      const childValue = isArray
        ? value[index]
        : (value as Record<string, unknown>)[key];
      const childPath = isArray
        ? `${path}[${key}]`
        : /^[A-Za-z_$][\w$]*$/.test(key)
          ? `${path}.${key}`
          : `${path}[${JSON.stringify(key)}]`;
      const child = buildTreeNode({
        label: key,
        path: childPath,
        value: childValue,
        level: level + 1,
        expandedAll,
        expandedPaths,
        searchQuery,
        onToggle,
        onCopy,
        remaining: remaining - renderedCount,
      });
      children.push(child.element);
      renderedCount += child.count;
      if (child.truncated) {
        truncated = true;
        break;
      }
    }
    if (renderedCount >= remaining && childCount > children.length) {
      truncated = true;
    }
    if (truncated) {
      children.push(
        <p
          key={`${path}-limit`}
          className="py-2 text-xs text-amber-700 dark:text-amber-300"
        >
          Tree display is limited to 3,000 nodes or 80 levels. Use search or
          JSONPath to inspect more.
        </p>,
      );
    }
  }

  return {
    element: (
      <div
        key={path}
        role="treeitem"
        aria-expanded={isContainer ? expanded : undefined}
        aria-selected={false}
      >
        <div
          className="group flex min-h-8 min-w-max items-center gap-2 rounded-md pr-2 hover:bg-slate-50 dark:hover:bg-slate-900"
          style={{ paddingLeft: `${level * 16}px` }}
        >
          {isContainer ? (
            <button
              type="button"
              aria-label={`${expanded ? "Collapse" : "Expand"} ${label}`}
              onClick={() => onToggle(path, !expanded)}
              className="grid size-5 shrink-0 place-items-center rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <span aria-hidden="true">{expanded ? "▾" : "▸"}</span>
            </button>
          ) : (
            <span className="size-5 shrink-0" />
          )}
          <span
            className={`max-w-56 truncate ${
              isRoot
                ? "font-semibold text-slate-900 dark:text-slate-100"
                : "text-slate-700 dark:text-slate-200"
            }`}
            title={label}
          >
            <HighlightedText value={label} query={searchQuery} />
          </span>
          {!isRoot && <span className="text-slate-400">:</span>}
          <span className={`text-xs ${typeColor(typeName)}`}>{typeName}</span>
          {isContainer ? (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isArray
                ? `${childCount} ${childCount === 1 ? "item" : "items"}`
                : `${childCount} ${childCount === 1 ? "key" : "keys"}`}
            </span>
          ) : (
            <span
              className={`max-w-[min(55vw,36rem)] truncate ${typeColor(typeName)}`}
              title={String(value)}
            >
              <HighlightedText value={preview} query={searchQuery} />
            </span>
          )}
          <button
            type="button"
            onClick={() => onCopy(value, path)}
            aria-label={`Copy ${label} value`}
            title="Copy JSON value"
            className="ml-1 rounded px-1.5 py-0.5 text-[10px] text-slate-500 opacity-100 hover:bg-slate-200 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-slate-700"
          >
            Copy
          </button>
        </div>
        {isContainer && expanded && <div role="group">{children}</div>}
      </div>
    ),
    count: renderedCount,
    truncated,
  };
}

function formatPrimitive(value: unknown): string {
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}

function typeColor(type: string): string {
  switch (type) {
    case "string":
      return "text-emerald-700 dark:text-emerald-300";
    case "number":
      return "text-blue-700 dark:text-blue-300";
    case "boolean":
      return "text-violet-700 dark:text-violet-300";
    case "null":
      return "text-rose-700 dark:text-rose-300";
    case "object":
    case "array":
      return "text-amber-700 dark:text-amber-300";
    default:
      return "text-slate-700 dark:text-slate-300";
  }
}

function HighlightedText({ value, query }: { value: string; query: string }) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return value;
  const lowerValue = value.toLocaleLowerCase();
  const lowerQuery = normalizedQuery.toLocaleLowerCase();
  const start = lowerValue.indexOf(lowerQuery);
  if (start < 0) return value;
  const end = start + normalizedQuery.length;
  return (
    <>
      {value.slice(0, start)}
      <mark className="rounded bg-amber-200 text-inherit dark:bg-amber-700">
        {value.slice(start, end)}
      </mark>
      {value.slice(end)}
    </>
  );
}
