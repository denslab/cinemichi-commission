import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Commission by Cinemichi Production", template: "%s · Cinemichi Production" },
  description: "Hasil commission dan kolaborasi fotografi & videografi Cinemichi Production.",
};

// Typography, colour and layout come in the design phase (impeccable skill).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
