import type { Metadata } from "next";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Contact",
  description:
    "Send Daros 360 Tools feedback, report accessibility concerns, or request a new free browser-based tool.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Contact", href: "/contact" },
        ]}
      />
      <h1 className="text-4xl font-bold">Contact Us</h1>
      <p className="mt-5 leading-7 text-slate-600 dark:text-slate-300">
        For feedback, accessibility concerns or tool requests, contact us at{" "}
        <a
          className="font-semibold text-violet-600"
          href="mailto:daros360tools@gmail.com"
        >
          daros360tools@gmail.com
        </a>
        .
      </p>
    </main>
  );
}
