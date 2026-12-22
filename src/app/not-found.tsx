import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

export const metadata: Metadata = { title: "Not found" };

/** The site's own 404, in place of Next's default black page. */
export default function NotFound() {
  return (
    <main className="grid flex-1 border-b border-border lg:grid-cols-[minmax(0,1fr)_480px]">
      <div className="flex flex-col px-5 py-10 sm:px-8 sm:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 self-start py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
        >
          <ArrowLeftIcon aria-hidden />
          All works
        </Link>
        <h1 className="mt-14 max-w-[14ch] font-brand text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] tracking-[-0.02em] sm:mt-20">
          Nothing here
        </h1>
        <p className="mt-4 max-w-[46ch] text-muted-foreground">
          This page doesn&apos;t exist, or the work was taken down. Every published work is on the home page.
        </p>
      </div>
      <div className="keep-light flex min-h-40 items-end bg-tiffany p-5 text-graphite sm:p-6">
        <p className="font-brand text-[clamp(4rem,12vw,8rem)] leading-none tabular-nums">404</p>
      </div>
    </main>
  );
}
