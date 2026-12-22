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
  AnimatedTabsTrigger,
} from "@/components/dens-pro/animated-tabs/animated-tabs";
import { MasonryFeed } from "@/components/dens-pro/masonry-feed/masonry-feed";
import { Photo } from "@/components/photo";
import type { WorkCard } from "@/lib/catalog-types";
import { MEMBERS } from "@/lib/members";

const TABS = [{ slug: "all", name: "All" }, ...MEMBERS];

/** Caption block under a tile image: two text lines plus padding. */
const CAPTION_HEIGHT = 58;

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
      className="flex flex-col bg-tiffany p-5 text-graphite sm:p-6"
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
          style={{ aspectRatio: `${w} / ${h}` }}
        >
          {work.cover && work.cover.sources.length ? (
            <Photo
              asset={work.cover}
              sizes="(min-width: 1280px) 17vw, (min-width: 768px) 25vw, 50vw"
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
        <div className="px-3 py-2.5">
          <h3 className="truncate text-sm font-medium">{work.title}</h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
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
  sketch,
}: {
  works: WorkCard[];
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

      {/* Home only: the folder tabs and their panel sit inset from the screen edge,
          like a folder on a desk. The work page stays full-bleed. */}
      <div className="bg-background px-3 pt-2 sm:px-6">
        <AnimatedTabsList variant="folder" aria-label="Filter work by member">
          {TABS.map((t) => (
            <AnimatedTabsTrigger key={t.slug} value={t.slug}>
              {t.name}
              <AnimatedTabsCount className="in-data-[state=active]:text-foreground">
                {worksOf(t.slug).length}
              </AnimatedTabsCount>
            </AnimatedTabsTrigger>
          ))}
        </AnimatedTabsList>
      </div>

      {/* MasonryFeed decides what to render from its position on screen, so
          only the active tab mounts a feed. */}
      {/* Dot grid after Dens-UI Pro's DotGrid "subtle" preset (made finer at the user's request: 1px dots, 14px apart, ink at 22%),
          drawn in CSS: the gallery grows with every work, too tall for one WebGL canvas on phones. */}
      <AnimatedTabsPanels data-radius="" className="mx-3 mb-3 rounded-b-[9px] bg-surface sm:mx-6 sm:mb-6 bg-[radial-gradient(circle,color-mix(in_oklab,var(--foreground)_22%,transparent)_1px,transparent_1.1px)] bg-size-[14px_14px] bg-position-[7px_7px] p-3 sm:p-6">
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
                  (col * w.ratio[1]) / w.ratio[0] + CAPTION_HEIGHT
                }
                renderItem={(w) => (
                  <Tile work={w} showMember={t.slug === "all"} />
                )}
                minColumnWidth={160}
                maxColumns={6}
                gap={12}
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
    </AnimatedTabs>
  );
}
