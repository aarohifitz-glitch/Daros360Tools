"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GlobalSearch } from "./global-search";
import { Logo } from "./logo";

export function Header() {
  const [dark, setDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("daros-360-tools-theme");
      if (saved === null) {
        saved = localStorage.getItem("toolora-theme");
        if (saved !== null) {
          localStorage.setItem("daros-360-tools-theme", saved);
          localStorage.removeItem("toolora-theme");
        }
      }
    } catch {
      saved = null;
    }
    const enabled = saved === "dark";
    document.documentElement.classList.toggle("dark", enabled);
    queueMicrotask(() => setDark(enabled));
  }, []);

  function toggleTheme() {
    const enabled = !dark;
    setDark(enabled);
    document.documentElement.classList.toggle("dark", enabled);
    try {
      localStorage.setItem("daros-360-tools-theme", enabled ? "dark" : "light");
    } catch {
      // Theme still works for the current page if storage is unavailable.
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex h-20 max-w-7xl items-center gap-4 px-4 sm:h-[104px] sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="Daros 360 Tools home"
        >
          <span className="rounded-xl bg-white p-1">
            <Logo
              className="hidden h-[84px] w-auto object-contain sm:block"
              variant="full"
            />
            <Logo
              className="size-[60px] object-contain sm:hidden"
              variant="mark"
            />
          </span>
        </Link>
        <nav
          className="ml-6 hidden items-center gap-6 text-[13px] font-medium text-slate-600 lg:flex xl:gap-7 dark:text-slate-300"
          aria-label="Main navigation"
        >
          <Link href="/tools" className="transition-colors hover:text-blue-600">
            All Tools
          </Link>
          <Link
            href="/tools/image"
            className="transition-colors hover:text-blue-600"
          >
            Image & PDF
          </Link>
          <Link
            href="/tools/text"
            className="transition-colors hover:text-blue-600"
          >
            Text
          </Link>
          <Link
            href="/tools/developer"
            className="transition-colors hover:text-blue-600"
          >
            Developer
          </Link>
          <Link href="/about" className="transition-colors hover:text-blue-600">
            About
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <GlobalSearch />
          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
            aria-label={dark ? "Use light theme" : "Use dark theme"}
          >
            {dark ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-[18px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <circle cx="12" cy="12" r="4" />
                <path
                  d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-[18px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path
                  d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.6 8.6 0 1 0 20.2 15.4Z"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          >
            {mobileOpen ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-950"
          aria-label="Mobile navigation"
        >
          {[
            ["All Tools", "/tools"],
            ["Image Tools", "/tools/image"],
            ["PDF Tools", "/tools/pdf"],
            ["Text Tools", "/tools/text"],
            ["Developer Tools", "/tools/developer"],
            ["About Daros 360 Tools", "/about"],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
