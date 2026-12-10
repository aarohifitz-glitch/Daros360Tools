import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { SiteStructuredData } from "@/components/seo-structured-data";
import { siteName, siteUrl } from "@/lib/seo";

const geistSans = Geist({
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

const themeInitializationScript = `
  (function () {
    var theme = null;
    try {
      theme = localStorage.getItem("daros-360-tools-theme");
      if (theme === null) {
        theme = localStorage.getItem("toolora-theme");
        if (theme !== null) {
          localStorage.setItem("daros-360-tools-theme", theme);
          localStorage.removeItem("toolora-theme");
        }
      }
    } catch (error) {}
    document.documentElement.classList.toggle("dark", theme === "dark");
  })();
`;

export const metadata: Metadata = {
  applicationName: "Daros 360 Tools",
  title: {
    default: "All Your Essential Tools in One Place | Daros 360 Tools",
    template: "%s | Daros 360 Tools",
  },
  description:
    "Discover free online tools to compress images, manage PDFs, format text, convert files and simplify everyday tasks.",
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: "All Your Essential Tools in One Place",
    description:
      "Discover free online tools to compress images, manage PDFs, format text, convert files and simplify everyday tasks.",
    url: siteUrl,
    siteName,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "All Your Essential Tools in One Place",
    description:
      "Discover free online tools to compress images, manage PDFs, format text, convert files and simplify everyday tasks.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.className} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <Script id="daros-theme-initialization" strategy="beforeInteractive">
          {themeInitializationScript}
        </Script>
        <SiteStructuredData />
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
