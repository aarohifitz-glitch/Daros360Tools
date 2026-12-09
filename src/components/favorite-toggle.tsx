"use client";

import { toggleFavorite, useToolPreferenceIds } from "@/lib/local-preferences";

export function FavoriteToggle({
  toolId,
  toolName,
}: {
  toolId: string;
  toolName: string;
}) {
  const favorites = useToolPreferenceIds("favorites");
  const isFavorite = favorites.includes(toolId);

  return (
    <button
      type="button"
      aria-label={`${isFavorite ? "Remove" : "Add"} ${toolName} ${isFavorite ? "from" : "to"} favorites`}
      aria-pressed={isFavorite}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
      onClick={() => toggleFavorite(toolId)}
      className="grid size-9 place-items-center rounded-xl border border-slate-200 bg-white/95 text-slate-400 shadow-sm transition hover:border-violet-200 hover:text-violet-600 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-violet-300"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-[18px]"
        fill={isFavorite ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path
          d="M20.8 8.8c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
