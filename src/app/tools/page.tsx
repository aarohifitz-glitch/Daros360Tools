import type { Metadata } from "next";
import {
  CollectionStructuredData,
  StructuredBreadcrumbs,
} from "@/components/seo-structured-data";
import { ToolLibrary } from "@/components/tool-library";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "All Online Tools",
  description:
    "Browse Daros 360 Tools' free browser-based image, PDF, text, developer, calculator, and productivity tools.",
  path: "/tools",
  keywords: ["online tools", "free utilities", "browser-based tools"],
});

export default function ToolsPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "All Tools", href: "/tools" },
        ]}
      />
      <CollectionStructuredData
        name="All Online Tools"
        description="Browse free browser-based tools for common file, text, development, calculation, and productivity tasks."
        path="/tools"
      />
      <h1 className="text-3xl font-bold">All Tools</h1>
      <p className="mt-3 text-slate-600 dark:text-slate-300">
        Browse browser-based tools for work, study and everyday tasks.
      </p>
      <ToolLibrary />
    </main>
  );
}
