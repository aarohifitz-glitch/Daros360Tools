"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { activeTools } from "@/config/tools";
import { searchTools } from "@/lib/tool-search";

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const matches = query.trim()
    ? searchTools(query).slice(0, 8)
    : activeTools.filter((tool) => tool.isPopular).slice(0, 6);

  function closeSearch() {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }

  function navigateToActiveResult() {
    const tool = matches[activeIndex];
    if (!tool) return;
    router.push(`/tools/${tool.category}/${tool.slug}`);
    closeSearch();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 transition hover:border-violet-300 sm:w-52 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
        aria-label="Search tools"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-[18px] shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.4 4.4" strokeLinecap="round" />
        </svg>
        <span className="hidden sm:inline">Search tools</span>
        <kbd className="ml-auto hidden rounded border border-slate-200 px-1.5 py-0.5 text-[10px] sm:block dark:border-slate-700">
          ⌘K
        </kbd>
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/35 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && closeSearch()
          }
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="global-search-title"
            className="mx-auto mt-12 max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:mt-16 dark:border-slate-700 dark:bg-slate-950"
          >
            <h2 id="global-search-title" className="sr-only">
              Search tools
            </h2>
            <div className="flex items-center border-b border-slate-200 px-4 dark:border-slate-800">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5 shrink-0 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.4 4.4" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                role="combobox"
                aria-label="Search any tool"
                aria-expanded="true"
                aria-controls="global-search-results"
                aria-autocomplete="list"
                aria-activedescendant={
                  matches[activeIndex]
                    ? `global-search-option-${matches[activeIndex].id}`
                    : undefined
                }
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" && matches.length) {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      Math.min(index + 1, matches.length - 1),
                    );
                  }
                  if (event.key === "ArrowUp" && matches.length) {
                    event.preventDefault();
                    setActiveIndex((index) => Math.max(index - 1, 0));
                  }
                  if (event.key === "Enter") {
                    event.preventDefault();
                    navigateToActiveResult();
                  }
                }}
                placeholder="Search any tool..."
                className="h-14 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-slate-400 dark:text-white"
                autoFocus
              />
              <button
                type="button"
                onClick={closeSearch}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Esc
              </button>
            </div>
            <div
              id="global-search-results"
              role="listbox"
              aria-label={query.trim() ? "Matching tools" : "Popular tools"}
              className="max-h-[min(70vh,28rem)] overflow-y-auto p-2"
            >
              {matches.length ? (
                matches.map((tool, index) => (
                  <Link
                    key={tool.id}
                    id={`global-search-option-${tool.id}`}
                    href={`/tools/${tool.category}/${tool.slug}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={closeSearch}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 ${
                      index === activeIndex
                        ? "bg-violet-50 dark:bg-violet-950/40"
                        : "hover:bg-violet-50 dark:hover:bg-violet-950/30"
                    }`}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="size-[18px]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      >
                        <path
                          d="m8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-sm text-slate-900 dark:text-white">
                        {tool.name}
                      </strong>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">
                        {tool.description}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ↵
                    </span>
                  </Link>
                ))
              ) : (
                <p className="px-4 py-10 text-center text-sm text-slate-500">
                  No tools match “{query}”.
                </p>
              )}
            </div>
            <div className="hidden items-center gap-4 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400 sm:flex dark:border-slate-800">
              <span>
                <kbd className="rounded border border-slate-200 px-1 dark:border-slate-700">
                  ↑
                </kbd>{" "}
                <kbd className="rounded border border-slate-200 px-1 dark:border-slate-700">
                  ↓
                </kbd>{" "}
                to navigate
              </span>
              <span>
                <kbd className="rounded border border-slate-200 px-1 dark:border-slate-700">
                  ↵
                </kbd>{" "}
                to open
              </span>
              <span>
                <kbd className="rounded border border-slate-200 px-1 dark:border-slate-700">
                  esc
                </kbd>{" "}
                to close
              </span>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
