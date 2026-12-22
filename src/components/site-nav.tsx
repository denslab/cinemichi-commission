"use client";

import Link from "next/link";
import { Suspense } from "react";
import type * as React from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { LockIcon } from "lucide-react";
import { SmartNavbar } from "@/components/dens-pro/smart-navbar/smart-navbar";
import { NavbarActions, NavbarBrand } from "@/components/ui/navbar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { FeedItem } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { ThemeSwitch } from "@/components/theme-switch";

/** The site's mark: a solid triangle pointing right, onward to the work. */
function ArrowMark() {
  return (
    <svg viewBox="0 0 16 18" aria-hidden className="h-[18px] w-4">
      <path d="M1 0 16 9 1 18Z" fill="var(--graphite)" />
    </svg>
  );
}

/** The mark again, small, between titles in the feed. */
function FeedPip() {
  return (
    <svg viewBox="0 0 6 7" aria-hidden className="h-[7px] w-1.5 shrink-0 text-tiffany">
      <path d="M0 0 6 3.5 0 7Z" fill="currentColor" />
    </svg>
  );
}

/** Enough entries per run that one run is wider than any screen. */
const RUN_MIN = 14;

function FeedRun({ items, copy }: { items: FeedItem[]; copy?: boolean }) {
  const reps = Math.ceil(RUN_MIN / items.length);
  const run = Array.from({ length: reps }, (_, rep) =>
    items.map((w) => ({ ...w, key: `${rep}-${w.slug}`, echo: copy || rep > 0 })),
  ).flat();
  return (
    <ul
      className="flex shrink-0 items-center"
      data-copy={copy ? "" : undefined}
    >
      {run.map((w) => (
        <li
          key={w.key}
          className="flex items-center"
          aria-hidden={w.echo || undefined}
          data-echo={w.echo ? "" : undefined}
        >
          <Link
            href={`/works/${w.slug}`}
            tabIndex={w.echo ? -1 : undefined}
            className="group/feed flex h-14 items-center gap-2 whitespace-nowrap px-5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span className="font-medium underline-offset-4 group-hover/feed:underline">
              {w.title}
            </span>
            <span className="text-xs text-muted-foreground">{w.memberName}</span>
          </Link>
          <FeedPip />
        </li>
      ))}
    </ul>
  );
}

/**
 * Newest published titles, running right to left (the way the mark points).
 * Each run repeats the list past the screen width, and two runs make the loop
 * seamless; every repeat is hidden from assistive tech and the tab order. Hover or focus pauses it; with reduced
 * motion it stands still and scrolls by hand instead.
 */
function NewestFeed({ items }: { items: FeedItem[] }) {
  if (!items.length)
    return (
      <p className="flex h-14 min-w-0 flex-1 items-center px-5 text-sm text-muted-foreground">
        No published work yet.
      </p>
    );
  return (
    <section
      aria-label="Newest work"
      className="feed-marquee relative h-14 min-w-0 flex-1 overflow-hidden"
      style={{ "--feed-duration": `${Math.ceil(RUN_MIN / items.length) * items.length * 4}s` } as React.CSSProperties}
    >
      <div className="feed-track flex w-max">
        <FeedRun items={items} />
        <FeedRun items={items} copy />
      </div>
    </section>
  );
}

function LockButton({ active }: { active: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          asChild
          variant="ghost"
          size="icon"
          className={cn(
            "size-14 border-l border-border",
            active && "bg-accent",
          )}
        >
          <Link
            // /admin: the proxy sends signed-out visitors on to /login.
            href="/admin"
            prefetch={false}
            aria-label="Admin panel"
            aria-current={active ? "page" : undefined}
          >
            <LockIcon />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">Admin panel</TooltipContent>
    </Tooltip>
  );
}

function CurrentLockButton() {
  const segment = useSelectedLayoutSegment();
  return <LockButton active={segment === "login" || segment === "admin"} />;
}

export function SiteNav({ feed }: { feed: FeedItem[] }) {
  return (
    <SmartNavbar
      aria-label="Main"
      // Full-bleed: undo the Pro navbar's centred max width, gutter and shrink-on-scroll.
      headerClassName="px-0 pt-0 sm:px-0 [&>div]:max-w-none [&>div]:scale-100!"
      className="h-14 gap-0 border-b border-border bg-background py-0 pl-0 pr-0 ring-0"
    >
      <NavbarBrand asChild>
        <Link
          href="/"
          aria-label="Commission by Cinemichi Production, home"
          className="keep-light grid size-14 shrink-0 place-items-center bg-tiffany pl-0.5 transition-[background-color] hover:bg-tiffany/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-graphite"
        >
          <ArrowMark />
        </Link>
      </NavbarBrand>
      <NewestFeed items={feed} />
      <NavbarActions className="ml-0 shrink-0 gap-0 md:ml-0">
        <ThemeSwitch />
        {/* URL-dependent, so it sits in Suspense: dynamic routes like /admin/works/[id] prerender a shell. */}
        <Suspense fallback={<LockButton active={false} />}>
          <CurrentLockButton />
        </Suspense>
      </NavbarActions>
    </SmartNavbar>
  );
}
