"use client";

import * as React from "react";
import Link from "next/link";
import { ImageIcon, PlayIcon } from "lucide-react";
import { DitherField } from "@/components/dens-pro/effects-kit/dither-field";
import {
  AnimatedTabs,
  AnimatedTabsContent,
  AnimatedTabsCount,
  AnimatedTabsList,
  AnimatedTabsPanels,
  AnimatedTabsReveal,
  AnimatedTabsTrigger,
} from "@/components/dens-pro/animated-tabs/animated-tabs";
import { MasonryFeed } from "@/components/dens-pro/masonry-feed/masonry-feed";
import { Photo } from "@/components/photo";
import { FeaturedShow } from "@/components/featured-show";
import type { FeaturedView, WorkCard } from "@/lib/catalog-types";
import { MEMBERS } from "@/lib/members";

const TABS = [{ slug: "all", name: "All" }, ...MEMBERS];

/** Caption block under a tile image: two text lines plus padding. */
const CAPTION_HEIGHT = 68;

/**
 * The shape a card shows its cover at: the photo's own ratio, held between
 * 4:5 portrait and 3:2 landscape. A panorama or a tall phone shot is cropped
 * to that range, so a column never gets a thin strip or a towering card, and
 * portrait and landscape cards sit side by side in the masonry without gaps.
 */
function cardRatio([w, h]: [number, number]): number {
  return Math.min(3 / 2, Math.max(4 / 5, w / h));
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Small label over a figure, as on a spec sheet. */
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-graphite/80">{label}</p>
      <p className="mt-1 text-2xl font-medium tabular-nums tracking-[-0.02em] sm:text-[28px]">
        {value}
      </p>
    </div>
  );
}

/** The Tiffany index block. It follows the selected member. */
function Index({
  tab,
  works,
  sketch,
}: {
  tab: (typeof TABS)[number];
  works: WorkCard[];
  sketch: boolean;
}) {
  const commission = works.filter((w) => w.kind === "commission").length;
  const video = works.filter((w) => w.medium === "video").length;
  const all = tab.slug === "all";
  return (
    <aside
      aria-live="polite"
      className="flex flex-col keep-light bg-tiffany p-5 text-graphite sm:p-6"
    >
      <div className="flex items-baseline justify-between gap-4 text-[11px] text-graphite/80">
        <p>{all ? "Cinemichi Production" : "Member"}</p>
        {sketch && <p>Placeholder figures</p>}
      </div>
      <p className="mt-2 text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
        {all ? "All members" : tab.name}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-graphite/20 pt-5 lg:mt-auto">
        <Field label="Works" value={pad(works.length)} />
        <Field
          label={all ? "Members" : "Videos"}
          value={pad(all ? MEMBERS.length : video)}
        />
        <Field label="Commission" value={pad(commission)} />
        <Field label="Collaboration" value={pad(works.length - commission)} />
      </div>
    </aside>
  );
}

function Tile({ work, showMember }: { work: WorkCard; showMember: boolean }) {
  const [w, h] = work.ratio;
  return (
    <Link
      href={`/works/${work.slug}`}
      className="group block border border-border bg-lychee transition-colors duration-200 hover:border-graphite/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <article>
        <div
          className="relative grid place-items-center bg-graphite/[0.06] transition-colors duration-200 group-hover:bg-tiffany/25"
          style={{ aspectRatio: cardRatio(work.ratio) }}
        >
          {work.cover && work.cover.sources.length ? (
            <Photo
              asset={work.cover}
              sizes="(min-width: 1536px) 30vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <>
              {work.medium === "video" ? (
                <PlayIcon
                  aria-hidden
                  className="size-5 text-muted-foreground"
                />
              ) : (
                <ImageIcon
                  aria-hidden
                  className="size-5 text-muted-foreground"
                />
              )}
              <span className="absolute bottom-2 right-2.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                {w}:{h}
              </span>
            </>
          )}
        </div>
        <div className="px-4 py-3">
          <h3 className="truncate text-base font-medium">{work.title}</h3>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
            {work.kind === "commission" ? "Commission" : "Collaboration"}
            {" · "}
            {showMember
              ? work.memberName
              : work.medium === "video"
                ? "Video"
                : "Photo"}
          </p>
        </div>
      </article>
    </Link>
  );
}

export function Showcase({
  works,
  featured,
  sketch,
}: {
  works: WorkCard[];
  featured: FeaturedView[];
  sketch: boolean;
}) {
  const [active, setActive] = React.useState("all");
  const tab = TABS.find((t) => t.slug === active) ?? TABS[0];
  const worksOf = (slug: string) =>
    slug === "all" ? works : works.filter((w) => w.member === slug);

  return (
    <AnimatedTabs value={active} onValueChange={setActive} className="gap-0">
      <div className="grid border-b border-border lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <div className="relative isolate flex items-end overflow-hidden px-5 pb-8 pt-14 sm:px-8 sm:pb-10 sm:pt-24">
          {/* Ink dither behind the title: graphite at 35% on lychee, still under reduced motion. */}
          <DitherField preset="ink" className="absolute inset-0 -z-10" />
          <h1 className="inline-flex flex-col items-end font-brand">
            <span className="text-[clamp(2.75rem,11.5vw,6rem)] font-normal leading-[0.9] tracking-[-0.02em]">
              Commission
            </span>
            <span className="mt-2 text-sm sm:text-base">
              by Cinemichi Production
            </span>
          </h1>
        </div>
        <Index tab={tab} works={worksOf(tab.slug)} sketch={sketch} />
      </div>

      {/* Body: the featured slideshow on the left (mirroring the Index block on the
          right of the header), the member circles and the work on the right. */}
      <div className="grid gap-x-6 bg-background px-3 pb-3 sm:px-6 sm:pb-6 lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[480px_minmax(0,1fr)]">
        <div className="pt-3 sm:pt-4 lg:sticky lg:top-4 lg:self-start">
          <FeaturedShow slides={featured} />
        </div>
        <div className="min-w-0">
      {/* Home only: one circle per member, holding their initial. Hover, focus or
          the open tab widen it to the full name and the count. */}
      <div className="py-3 sm:py-4">
        <AnimatedTabsList variant="avatar" aria-label="Filter work by member">
          {TABS.map((t) => {
            const n = worksOf(t.slug).length;
            const all = t.slug === "all";
            return (
              <AnimatedTabsTrigger
                key={t.slug}
                value={t.slug}
                aria-label={`${all ? "All members" : t.name}, ${n} ${n === 1 ? "work" : "works"}`}
                className={all ? "text-[13px]" : undefined}
              >
                <span aria-hidden>{all ? t.name : t.name[0]}</span>
                <AnimatedTabsReveal aria-hidden>
                  {!all && <span>{t.name.slice(1)}</span>}
                  <AnimatedTabsCount className="pl-2 in-data-[state=active]:text-lychee/70">
                    {n}
                  </AnimatedTabsCount>
                </AnimatedTabsReveal>
              </AnimatedTabsTrigger>
            );
          })}
        </AnimatedTabsList>
      </div>

      {/* MasonryFeed decides what to render from its position on screen, so
          only the active tab mounts a feed. */}
      {/* Dot grid after Dens-UI Pro's DotGrid "subtle" preset (made finer at the user's request: 1px dots, 14px apart, ink at 22%),
          drawn in CSS: the gallery grows with every work, too tall for one WebGL canvas on phones. */}
      <AnimatedTabsPanels data-radius="" className="rounded-[12px] bg-surface bg-[radial-gradient(circle,color-mix(in_oklab,var(--foreground)_22%,transparent)_1px,transparent_1.1px)] bg-size-[14px_14px] bg-position-[7px_7px] p-3 sm:p-6">
        {TABS.map((t) => (
          <AnimatedTabsContent key={t.slug} value={t.slug}>
            {sketch && (
              <p className="mb-3 text-[11px] text-muted-foreground sm:mb-4">
                Sketch: placeholder tiles and figures, not real work.
              </p>
            )}
            {active === t.slug && (
              <MasonryFeed
                aria-label={t.slug === "all" ? "All work" : `Work by ${t.name}`}
                items={worksOf(t.slug)}
                getKey={(w) => w.id}
                estimateHeight={(w, col) =>
                  col / cardRatio(w.ratio) + CAPTION_HEIGHT
                }
                renderItem={(w) => (
                  <Tile work={w} showMember={t.slug === "all"} />
                )}
                minColumnWidth={240}
                maxColumns={4}
                gap={16}
                empty={
                  <p className="py-24 text-center text-sm text-muted-foreground">
                    {t.slug === "all"
                      ? "No work has been published yet."
                      : `${t.name} hasn't published any work yet.`}
                  </p>
                }
                end={<span className="sr-only">End of list</span>}
              />
            )}
          </AnimatedTabsContent>
        ))}
      </AnimatedTabsPanels>
        </div>
      </div>
    </AnimatedTabs>
  );
}
