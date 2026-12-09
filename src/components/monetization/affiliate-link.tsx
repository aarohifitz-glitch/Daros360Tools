import type { ReactNode } from "react";

function validateAffiliateUrl(href: string) {
  const url = new URL(href);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error(
      "Affiliate links must use an HTTPS URL without credentials.",
    );
  }
  return url.toString();
}

export function AffiliateDisclosure() {
  return (
    <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
      Affiliate disclosure: Daros 360 Tools may earn a commission if you
      purchase through this link. The merchant sets product pricing and purchase
      terms.
    </p>
  );
}

export function AffiliateLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const safeHref = validateAffiliateUrl(href);
  return (
    <aside className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <a
        href={safeHref}
        rel="sponsored nofollow noreferrer"
        className="font-semibold text-violet-700 underline-offset-4 hover:underline dark:text-violet-300"
      >
        {children}
      </a>
      <div className="mt-2">
        <AffiliateDisclosure />
      </div>
    </aside>
  );
}
