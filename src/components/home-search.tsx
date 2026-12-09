"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { searchTools } from "@/lib/tool-search";

export function HomeSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const normalizedQuery = query.trim();
  const results = normalizedQuery
    ? searchTools(normalizedQuery).slice(0, 5)
    : [];

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (results[0]) {
      router.push(`/tools/${results[0].category}/${results[0].slug}`);
    } else if (!normalizedQuery) {
      router.push("/tools");
    }
  }

  return (
    <div className="relative z-20 mx-auto w-full max-w-2xl">
      <form
        onSubmit={submitSearch}
        role="search"
        className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_12px_40px_-24px_rgba(47,37,106,0.35)] transition focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-violet-950"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="ml-3 size-5 shrink-0 text-slate-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.4 4.4" strokeLinecap="round" />
        </svg>
        <label className="sr-only" htmlFor="home-tool-search">
          Search all tools
        </label>
        <input
          id="home-tool-search"
          type="search"
          role="combobox"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setQuery("");
          }}
          placeholder="What would you like to do?"
          autoComplete="off"
          aria-expanded={Boolean(normalizedQuery)}
          aria-controls={normalizedQuery ? "home-search-results" : undefined}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          className="h-12 min-w-0 flex-1 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 sm:text-base dark:text-white"
        />
        <button
          type="submit"
          className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 sm:px-5"
        >
          <span className="hidden sm:inline">Search</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              d="M3 10h13m-5-5 5 5-5 5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </form>
      {normalizedQuery && (
        <div
          id="home-search-results"
          role="listbox"
          aria-label="Matching tools"
          className="absolute inset-x-0 top-[calc(100%+0.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 text-left shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {results.length ? (
            results.map((tool) => (
              <Link
                key={tool.id}
                href={`/tools/${tool.category}/${tool.slug}`}
                role="option"
                aria-selected="false"
                className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 transition hover:bg-violet-50 dark:hover:bg-violet-950/40"
              >
                <span className="min-w-0">
                  <strong className="block truncate text-sm text-slate-900 dark:text-white">
                    {tool.name}
                  </strong>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {tool.description}
                  </span>
                </span>
                <span aria-hidden="true" className="text-violet-500">
                  ↗
                </span>
              </Link>
            ))
          ) : (
            <p className="px-4 py-5 text-sm text-slate-500">
              No matching tools yet. Press Enter to browse all tools.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
