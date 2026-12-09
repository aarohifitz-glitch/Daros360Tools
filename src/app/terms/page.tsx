import type { Metadata } from "next";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Terms and Conditions",
  description:
    "Review the terms for using Daros 360 Tools' free browser-based online tools and validating their results.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Terms and Conditions", href: "/terms" },
        ]}
      />
      <h1 className="text-4xl font-bold">Terms and Conditions</h1>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Last updated: December 9, 2026
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Using Daros 360 Tools</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Daros 360 Tools provides browser-based utilities for common image,
          PDF, text, development, calculation, and productivity tasks. You may
          use the tools for lawful purposes and in accordance with these terms.
          You are responsible for making sure you have the right to use any file
          or content you process.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Your content and results</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          You retain responsibility for the content you enter and the files you
          select. Tool processing happens in your browser; you choose whether to
          copy or download a result. Check important results before relying on
          them, and keep an original copy of important files.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Accuracy and professional advice</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Tools are provided for convenience and may have limitations due to
          browser support, input quality, file structure, or calculation
          assumptions. Calculations and conversions are estimates and are not
          medical, legal, tax, investment, or other professional advice. Verify
          results with a qualified source when accuracy is important.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Availability and changes</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Daros 360 Tools is provided on an as-available basis. Features may
          change, become unavailable, or be removed as the site is maintained.
          We do not promise uninterrupted operation or that every tool will
          support every browser, device, or file.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Third-party content</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Daros 360 Tools may link to third-party sites or, in the future,
          display clearly labelled advertising or affiliate recommendations.
          Third-party sites and services are governed by their own terms and
          policies. If an affiliate relationship is used, Daros 360 Tools may
          receive a commission; the merchant sets product pricing and purchase
          terms.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Disclaimers and liability</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          To the extent permitted by applicable law, Daros 360 Tools is provided
          without warranties, and Daros 360 Tools is not responsible for losses
          arising from reliance on an unverified result, an interruption, or a
          third-party service. Nothing in these terms limits a right or
          liability that cannot legally be excluded.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Contact</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Questions about these terms can be sent to{" "}
          <a
            href="mailto:daros360tools@gmail.com"
            className="font-semibold text-violet-700 underline dark:text-violet-300"
          >
            daros360tools@gmail.com
          </a>
          .
        </p>
      </section>
    </main>
  );
}
