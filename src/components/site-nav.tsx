"use client";

import Link from "next/link";
import { Suspense } from "react";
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
import { cn } from "@/lib/utils";

/** A small square-cornered folder: the site's mark. */
function FolderMark() {
  return (
    <svg viewBox="0 0 22 18" aria-hidden className="h-[18px] w-[22px]">
      <path d="M2 2h8l2 2.5h8V18H2Z" fill="var(--graphite)" />
      <rect x="2" y="7.5" width="18" height="3" fill="var(--lychee)" />
    </svg>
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
            href="/login"
            aria-label="Admin sign in"
            aria-current={active ? "page" : undefined}
          >
            <LockIcon />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">Admin sign in</TooltipContent>
    </Tooltip>
  );
}

function CurrentLockButton() {
  const segment = useSelectedLayoutSegment();
  return <LockButton active={segment === "login" || segment === "admin"} />;
}

export function SiteNav() {
  return (
    <SmartNavbar
      aria-label="Main"
      // Full-bleed: undo the Pro navbar's centred max width, gutter and shrink-on-scroll.
      headerClassName="px-0 pt-0 sm:px-0 [&>div]:max-w-none [&>div]:scale-100!"
      className="h-14 gap-0 border-b border-border bg-background py-0 pl-0 pr-0 ring-0"
    >
      <NavbarBrand asChild>
        <Link href="/">
          <span className="grid size-14 place-items-center bg-tiffany">
            <FolderMark />
          </span>
          <span className="font-brand pl-1 text-[15px] font-bold tracking-[0.01em]">
            Cinemichi
          </span>
        </Link>
      </NavbarBrand>
      <NavbarActions className="ml-auto md:ml-auto">
        {/* URL-dependent, so it sits in Suspense: dynamic routes like /admin/works/[id] prerender a shell. */}
        <Suspense fallback={<LockButton active={false} />}>
          <CurrentLockButton />
        </Suspense>
      </NavbarActions>
    </SmartNavbar>
  );
}
