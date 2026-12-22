import type { Metadata } from "next";
import { Fragment, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import { FrameSequence } from "@/components/frame-sequence";
import { findWork, isSketch, workSlugs } from "@/lib/catalog";
import type { WorkCard } from "@/lib/catalog-types";
import { instagramUrl } from "@/lib/instagram";

export function generateStaticParams() {
  return workSlugs();
}

export async function generateMetadata({
  params,
}: PageProps<"/works/[slug]">): Promise<Metadata> {
  const found = await findWork((await params).slug);
  return found
    ? { title: found.work.title, description: found.work.summary ?? undefined }
    : {};
}

function Spec({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-b border-graphite/20 py-2.5">
      <dt className="text-[11px] leading-5 text-graphite/80">{label}</dt>
      <dd className="text-sm leading-5">{children}</dd>
    </div>
  );
}

/** An Instagram profile, opened in a new tab. */
function Instagram({
  handle,
  children,
}: {
  handle: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={instagramUrl(handle)}
      target="_blank"
      rel="noopener noreferrer"
      className="group/ig inline-flex items-baseline gap-1 underline decoration-graphite/40 underline-offset-[3px] transition-[text-decoration-color] hover:decoration-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-graphite focus-visible:ring-offset-2 focus-visible:ring-offset-tiffany"
    >
      {children}
      <ArrowUpRightIcon
        aria-hidden
        className="size-3 shrink-0 self-center transition-transform group-hover/ig:-translate-y-px group-hover/ig:translate-x-px"
      />
      <span className="sr-only">(Instagram, opens in a new tab)</span>
    </a>
  );
}

function Pager({
  work,
  dir,
}: {
  work: WorkCard | null;
  dir: "previous" | "next";
}) {
  const next = dir === "next";
  if (!work)
    return (
      <div
        aria-hidden
        className={next ? "border-l border-border" : undefined}
      />
    );
  return (
    <Link
      href={`/works/${work.slug}`}
      rel={next ? "next" : "prev"}
      className={`group flex flex-col gap-2 px-5 py-6 transition-colors duration-200 hover:bg-tiffany/35 focus-visible:bg-tiffany/35 focus-visible:outline-none sm:px-8 sm:py-8 ${next ? "items-end border-l border-border text-right" : ""}`}
    >
      <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground [&_svg]:size-3.5">
        {!next && <ArrowLeftIcon aria-hidden />}
        {next ? "Next" : "Previous"}
        {next && <ArrowRightIcon aria-hidden />}
      </span>
      <span className="font-brand text-xl leading-tight sm:text-3xl">
        {work.title}
      </span>
    </Link>
  );
}

/** Instant shell while the slug resolves: same blocks as the page, no content. */
function WorkSkeleton() {
  return (
    <main aria-busy className="w-full">
      <div className="grid border-b border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <div className="px-5 pb-10 pt-6 sm:px-8 sm:pb-12 sm:pt-8">
          <div className="h-8 w-24" />
          <div className="mt-14 h-[clamp(2.5rem,7vw,5.5rem)] w-2/3 bg-graphite/[0.07] sm:mt-20" />
          <div className="mt-6 h-12 w-1/2 bg-graphite/[0.05]" />
        </div>
        <div className="min-h-64 bg-tiffany" />
      </div>
    </main>
  );
}

export default function WorkPage({ params }: PageProps<"/works/[slug]">) {
  return (
    <Suspense fallback={<WorkSkeleton />}>
      <Work params={params} />
    </Suspense>
  );
}

async function Work({ params }: Pick<PageProps<"/works/[slug]">, "params">) {
  const found = await findWork((await params).slug);
  if (!found) notFound();
  const { work, previous, next } = found;

  return (
    <main className="w-full">
      <header className="grid border-b border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <div className="flex flex-col px-5 pb-10 pt-6 sm:px-8 sm:pb-12 sm:pt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 self-start py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
          >
            <ArrowLeftIcon aria-hidden />
            All works
          </Link>
          <h1 className="mt-14 max-w-[14ch] font-brand text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] tracking-[-0.02em] sm:mt-20">
            {work.title}
          </h1>
          {work.summary && (
            <p className="mt-6 max-w-[52ch] text-base leading-relaxed text-muted-foreground">
              {work.summary}
            </p>
          )}
        </div>

        <aside className="keep-light bg-tiffany p-5 text-graphite sm:p-6">
          <div className="flex items-baseline justify-between text-[11px] text-graphite/80">
            <p>{work.kind === "commission" ? "Commission" : "Collaboration"}</p>
            {isSketch() && <p>Placeholder details</p>}
          </div>
          <dl className="mt-4 border-t border-graphite/20">
            <Spec label="Photographer">
              {work.memberInstagram ? (
                <Instagram handle={work.memberInstagram}>
                  {work.memberName} - @{work.memberInstagram}
                </Instagram>
              ) : (
                work.memberName
              )}
            </Spec>
            {work.clients.length > 0 && (
              <Spec label={work.clients.length > 1 ? "Clients" : "Client"}>
                {work.clients.map((c, i) => (
                  <Fragment key={c.instagram ?? c.label}>
                    {i > 0 && ", "}
                    {c.instagram ? (
                      <Instagram handle={c.instagram}>@{c.instagram}</Instagram>
                    ) : (
                      c.label
                    )}
                  </Fragment>
                ))}
              </Spec>
            )}
            {work.place && <Spec label="Place">{work.place}</Spec>}
            {work.year && <Spec label="Year">{work.year}</Spec>}
            <Spec label="Frames">
              {String(work.frames.length).padStart(2, "0")}
            </Spec>
            {work.camera && <Spec label="Camera">{work.camera}</Spec>}
            {work.lenses.length > 0 && (
              <Spec label={work.lenses.length > 1 ? "Lenses" : "Lens"}>
                {work.lenses.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </Spec>
            )}
          </dl>
        </aside>
      </header>

      <div className="py-2 lg:py-[7vw]">
        <FrameSequence frames={work.frames} title={work.title} />
      </div>

      <nav
        aria-label="More work"
        className="grid grid-cols-2 border-t border-border"
      >
        <Pager work={previous} dir="previous" />
        <Pager work={next} dir="next" />
      </nav>
    </main>
  );
}
