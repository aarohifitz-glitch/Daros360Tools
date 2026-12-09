"use client";

import { useEffect } from "react";
import { recordRecentlyUsed } from "@/lib/local-preferences";

export function TrackToolUsage({ toolId }: { toolId: string }) {
  useEffect(() => {
    recordRecentlyUsed(toolId);
  }, [toolId]);

  return null;
}
