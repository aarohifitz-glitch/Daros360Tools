"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Daros 360 Tools route error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[65vh] flex-col items-center justify-center px-5 py-16 text-center">
      <title>Something went wrong | Daros 360 Tools</title>
      <Logo className="h-12 w-auto" />
      <h1 className="mt-8 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-slate-600 dark:text-slate-300">
        Daros 360 Tools couldn&apos;t load this page. Please try again.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-500 hover:text-violet-700 dark:border-slate-700 dark:text-slate-200"
        >
          Go to homepage
        </Link>
      </div>
    </main>
  );
}
