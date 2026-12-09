import type { Metadata } from "next";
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
    >
      <body className="min-h-full flex flex-col">
        <SiteStructuredData />
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
