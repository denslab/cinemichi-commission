import type { Metadata } from "next";
import Script from "next/script";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { THEME_SCRIPT } from "@/lib/theme";
import { newestWorks } from "@/lib/catalog";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Commission by Cinemichi Production", template: "%s · Commission" },
  description: "Commission and collaboration work in photography and videography by Cinemichi Production.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script adds .dark before React loads, so the class differs from the server's.
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        {/* beforeInteractive: Next puts it in <head>, ahead of the first paint. */}
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <SiteNav feed={await newestWorks()} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
