import type { Metadata } from "next";
import Link from "next/link";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { categories } from "@/config/categories";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "About Us",
  description:
    "Learn about Daros 360 Tools' free online tools, browser-based processing, and privacy-first approach to everyday tasks.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "About Daros 360 Tools", href: "/about" },
        ]}
      />
      <h1 className="text-4xl font-bold">About Daros 360 Tools</h1>
      <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-300">
        Daros 360 Tools is a collection of practical online tools for everyday
        work, study, and creative projects. The goal is to make common tasks
        easy to find and straightforward to complete, without requiring an
        account.
      </p>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Tools for everyday tasks</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Browse tools for images, PDF documents, text, development,
          calculations, and productivity. New tools are managed through a
          central catalog so that each tool has its own instructions and page.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/tools/${category.slug}`}
                className="block rounded-xl border border-slate-200 p-4 font-semibold text-violet-700 transition hover:border-violet-300 hover:bg-violet-50 dark:border-slate-700 dark:text-violet-300 dark:hover:bg-violet-950/30"
              >
                Explore {category.name.toLocaleLowerCase()}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Designed to work in your browser</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Supported image, PDF, text, and calculation tasks are processed on
          your device using browser APIs and client-side libraries. Results are
          available to copy or download; files and text are not uploaded to a
          Daros 360 Tools processing service. Some operations depend on your
          device and browser, so larger files may take longer or exceed
          available memory.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Transparency</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Daros 360 Tools does not currently require accounts or display
          advertising by default. If advertising or affiliate recommendations
          are introduced, they will be clearly identified and described in the{" "}
          <Link
            href="/privacy-policy"
            className="font-semibold text-violet-700 underline dark:text-violet-300"
          >
            privacy policy
          </Link>{" "}
          and{" "}
          <Link
            href="/cookie-policy"
            className="font-semibold text-violet-700 underline dark:text-violet-300"
          >
            cookie policy
          </Link>
          .
        </p>
      </section>

      <p className="mt-10 leading-7 text-slate-600 dark:text-slate-300">
        Have a suggestion or need to report an issue?{" "}
        <Link
          href="/contact"
          className="font-semibold text-violet-700 underline dark:text-violet-300"
        >
          Contact Daros 360 Tools
        </Link>
        .
      </p>
    </main>
  );
}
