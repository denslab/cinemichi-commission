import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { ThemeScript } from "@/components/theme-script";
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
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col">
        <SiteNav feed={await newestWorks()} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
