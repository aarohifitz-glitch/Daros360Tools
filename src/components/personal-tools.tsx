"use client";

import Link from "next/link";
import { getToolById, type ToolDefinition } from "@/config/tools";
import {
  clearRecentlyUsed,
  setFavorites,
  useToolPreferenceIds,
} from "@/lib/local-preferences";
import { ToolCard } from "./tool-card";

export function PersonalTools() {
  const favoriteIds = useToolPreferenceIds("favorites");
  const recentIds = useToolPreferenceIds("recently-used");
  const favorites = favoriteIds
    .map(getToolById)
    .filter((tool): tool is ToolDefinition => tool?.isActive === true);
  const recent = recentIds
    .map(getToolById)
    .filter((tool): tool is ToolDefinition => tool?.isActive === true)
    .slice(0, 4);

  if (!favorites.length && !recent.length) return null;

  return (
    <section className="border-y border-violet-100 bg-violet-50/50 dark:border-violet-950 dark:bg-violet-950/10">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-400">
              Just for you
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              Pick up where you left off
            </h2>
          </div>
          <Link
            href="/tools"
            className="text-sm font-semibold text-violet-700 hover:underline dark:text-violet-300"
          >
            Open your tool library
          </Link>
        </div>

        {favorites.length > 0 && (
          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Favorite tools
              </h3>
              <button
                type="button"
                onClick={() => setFavorites([])}
                className="text-xs font-semibold text-slate-500 hover:text-red-600"
              >
                Clear favorites
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {favorites.slice(0, 4).map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </div>
        )}

        {recent.length > 0 && (
          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Recently used
              </h3>
              <button
                type="button"
                onClick={clearRecentlyUsed}
                className="text-xs font-semibold text-slate-500 hover:text-red-600"
              >
                Clear history
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recent.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
