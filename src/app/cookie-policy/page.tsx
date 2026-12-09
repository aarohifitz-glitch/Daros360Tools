import type { Metadata } from "next";
import { StructuredBreadcrumbs } from "@/components/seo-structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Cookie Policy",
  description:
    "Learn about Daros 360 Tools' use of browser storage for preferences and plans for future analytics or advertising technologies.",
  path: "/cookie-policy",
});

export default function CookiePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <StructuredBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Cookie Policy", href: "/cookie-policy" },
        ]}
      />
      <h1 className="text-4xl font-bold">Cookie Policy</h1>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Last updated: December 9, 2026
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Cookies and local storage</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Cookies are small values a site can store in your browser and send
          with later requests. Daros 360 Tools currently uses browser local
          storage, rather than cookies, for non-sensitive preferences: theme,
          favorites, and recently used tools. These values stay in the browser
          profile on your device and are not required to process tool inputs.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Current third-party technologies</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          Daros 360 Tools does not currently load analytics or advertising
          scripts by default. The AdSense component is only rendered when a
          placement is explicitly configured and its consent signal is granted.
          If advertising is enabled, the ad provider may use cookies or similar
          technologies under its own policies. External partner sites reached
          through an affiliate link may also use their own cookies.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Managing your choices</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          You can clear or restrict local storage and cookies through your
          browser&apos;s site settings. Clearing local storage removes saved
          Daros 360 Tools preferences. Browser settings for third-party cookies
          or advertising controls are provided by your browser or the relevant
          third-party service.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Policy updates and contact</h2>
        <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
          This policy will be updated if Daros 360 Tools&apos; use of cookies,
          local storage, analytics, or advertising changes. For questions, email{" "}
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
