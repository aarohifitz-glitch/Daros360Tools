import Link from "next/link";
import type { ToolDefinition } from "@/config/tools";
import { getToolById } from "@/config/tools";
import { categories } from "@/config/categories";
import {
  StructuredBreadcrumbs,
  ToolStructuredData,
} from "@/components/seo-structured-data";

export function ToolLayout({
  tool,
  children,
}: {
  tool: ToolDefinition;
  children: React.ReactNode;
}) {
  const category = categories.find((item) => item.id === tool.category);
  const relatedTools = tool.relatedTools
    .map((id) => getToolById(id))
    .filter((related): related is ToolDefinition => related?.isActive === true);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "All Tools", href: "/tools" },
          {
            label: category?.name ?? "Tools",
            href: `/tools/${category?.slug ?? tool.category}`,
          },
          {
            label: tool.name,
            href: `/tools/${category?.slug ?? tool.category}/${tool.slug}`,
          },
        ]}
      />
      <ToolStructuredData tool={tool} />
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {tool.name}
        </h1>
        <p className="mt-3 max-w-3xl text-lg text-slate-600 dark:text-slate-300">
          {tool.description} Files and text are processed locally in your
          browser.
        </p>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        {children}
      </div>
      {relatedTools.length > 0 && (
        <section className="mt-10" aria-labelledby="related-tools-heading">
          <h2
            id="related-tools-heading"
            className="text-xl font-bold text-slate-950 dark:text-white"
          >
            Related tools
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedTools.map((related) => {
              const relatedCategory = categories.find(
                (item) => item.id === related.category,
              );
              return (
                <li key={related.id}>
                  <Link
                    href={`/tools/${relatedCategory?.slug ?? related.category}/${related.slug}`}
                    className="block rounded-xl border border-slate-200 p-4 transition hover:border-violet-300 hover:bg-violet-50/50 dark:border-slate-700 dark:hover:border-violet-800 dark:hover:bg-violet-950/30"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {related.name}
                    </span>
                    <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                      {related.description}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="mt-10 grid gap-8 md:grid-cols-[2fr_1fr]">
        <article>
          <h2 className="text-xl font-bold">How to use</h2>
          <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
            Enter or upload your content above, configure the available options,
            and use the action button. Your result can be copied or downloaded
            when available. Daros 360 Tools does not send your files or text to
            a server.
          </p>
        </article>
        <aside>
          <h2 className="text-xl font-bold">Frequently asked questions</h2>
          <details className="mt-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
            <summary className="cursor-pointer font-medium">
              Is this tool free?
            </summary>
            <p className="mt-2 text-sm text-slate-500">
              Yes. This browser tool is free to use.
            </p>
          </details>
          <details className="mt-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
            <summary className="cursor-pointer font-medium">
              Are my files private?
            </summary>
            <p className="mt-2 text-sm text-slate-500">
              Processing happens locally in your browser and uploaded files are
              not retained.
            </p>
          </details>
        </aside>
      </section>
    </main>
  );
}
