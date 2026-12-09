import type { Metadata } from "next";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Pricing",
  description:
    "Explore Daros 360 Tools' free online tools. No subscriptions or accounts are currently required.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Pricing", href: "/pricing" },
        ]}
      />
      <span className="text-sm font-semibold text-violet-600">
        Simple pricing
      </span>
      <h1 className="mt-3 text-4xl font-bold">Everything starts free</h1>
      <p className="mt-5 text-lg text-slate-600 dark:text-slate-300">
        Daros 360 Tools currently provides its browser-based tools without subscriptions
        or account requirements.
      </p>
      <div className="mt-8 rounded-3xl border border-slate-200 p-8 shadow-sm dark:border-slate-800">
        <strong className="text-3xl">$0</strong>
        <p className="mt-2 text-slate-500">Free browser tools</p>
      </div>
    </main>
  );
}
