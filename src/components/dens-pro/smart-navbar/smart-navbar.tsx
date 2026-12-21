"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Navbar } from "@/components/ui/navbar"
import { activeSection, initialHide, nextHide, progressAt, type HideOptions } from "./scroll"

export * from "./scroll"

/*
 * SmartNavbar wraps the free Navbar with scroll behaviour:
 *
 *  - It slides away while the reader scrolls down and comes back as soon as they scroll up,
 *    near the top, or when focus moves into it (so keyboard users never lose it).
 *  - After a hero (an element or a pixel offset) it condenses: the bar scales down a little
 *    and its background cross-fades, for example from glass over a photo to a solid panel.
 *  - An optional reading-progress line runs along its bottom edge.
 *
 * Only transform and opacity animate. With reduced motion the bar still hides and condenses,
 * without the slide and the fade.
 *
 * useScrollSpy marks the section in view, for NavbarLink's `active`.
 */

type Variant = "solid" | "glass" | "ink"

const SURFACE: Record<Variant, string> = {
  solid: "bg-card shadow-panel ring-1 ring-border/60",
  glass: "bg-[rgb(12_11_11/0.34)] ring-1 ring-white/15 backdrop-blur-md backdrop-saturate-150",
  ink: "bg-rail",
}
const TEXT: Record<Variant, string> = {
  solid: "text-card-foreground",
  glass: "text-white",
  ink: "text-rail-foreground",
}

function useScrollFrame(onFrame: () => void) {
  const cb = React.useRef(onFrame)
  cb.current = onFrame
  React.useEffect(() => {
    let frame = 0
    const run = () => {
      frame = 0
      cb.current()
    }
    const on = () => {
      if (!frame) frame = requestAnimationFrame(run)
    }
    run()
    window.addEventListener("scroll", on, { passive: true })
    window.addEventListener("resize", on)
    return () => {
      window.removeEventListener("scroll", on)
      window.removeEventListener("resize", on)
      cancelAnimationFrame(frame)
    }
  }, [])
}

export interface SmartNavbarProps extends Omit<React.ComponentProps<"nav">, "children"> {
  children: React.ReactNode
  /** Slide away on scroll down, back on scroll up. Default true. */
  hideOnScroll?: boolean
  hideOptions?: HideOptions
  /** Condense once this element's bottom passes under the bar, or after this many px. */
  condenseAfter?: React.RefObject<HTMLElement | null> | number
  /** Look before condensing. Default "solid". */
  variant?: Variant
  /** Look once condensed. Default "solid". */
  condensedVariant?: Variant
  /** "fixed" floats over the page (for a hero underneath); "sticky" takes its own space. Default "sticky". */
  position?: "fixed" | "sticky"
  /** Draw a reading-progress line along the bottom edge. */
  progress?: boolean
  /** Classes for the outer header (width, padding). */
  headerClassName?: string
  /** Called when the bar hides or shows. */
  onHiddenChange?: (hidden: boolean) => void
}

export function SmartNavbar({
  children,
  hideOnScroll = true,
  hideOptions,
  condenseAfter,
  variant = "solid",
  condensedVariant = "solid",
  position = "sticky",
  progress = false,
  className,
  headerClassName,
  onHiddenChange,
  ...props
}: SmartNavbarProps) {
  const header = React.useRef<HTMLElement>(null)
  const bar = React.useRef<HTMLSpanElement>(null)
  const hideState = React.useRef(initialHide)
  const lastY = React.useRef(0)
  const [hidden, setHidden] = React.useState(false)
  const [condensed, setCondensed] = React.useState(false)
  const [focusWithin, setFocusWithin] = React.useState(false)
  const opts = React.useRef(hideOptions)
  opts.current = hideOptions

  useScrollFrame(() => {
    const y = Math.max(0, window.scrollY)
    if (hideOnScroll) {
      const next = nextHide(hideState.current, y, lastY.current, opts.current)
      hideState.current = next
      setHidden(next.hidden)
    } else setHidden(false)
    lastY.current = y

    if (condenseAfter !== undefined) {
      const h = header.current?.offsetHeight ?? 0
      const after = typeof condenseAfter === "number" ? condenseAfter : condenseAfter.current ? condenseAfter.current.getBoundingClientRect().bottom + y - h : Infinity
      setCondensed(y >= after)
    }
    if (progress && bar.current) {
      bar.current.style.transform = `scaleX(${progressAt(y, document.documentElement.scrollHeight, window.innerHeight)})`
    }
  })

  const shownHidden = hidden && !focusWithin
  const prev = React.useRef(shownHidden)
  React.useEffect(() => {
    if (prev.current !== shownHidden) onHiddenChange?.(shownHidden)
    prev.current = shownHidden
  }, [shownHidden, onHiddenChange])

  const look = condensed ? condensedVariant : variant
  return (
    <header
      ref={header}
      data-slot="smart-navbar"
      data-hidden={shownHidden ? "" : undefined}
      data-condensed={condensed ? "" : undefined}
      onFocus={() => setFocusWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false)
      }}
      className={cn(
        "inset-x-0 top-0 z-40 px-3 pt-3 transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.1,1)] motion-reduce:transition-none sm:px-4",
        position === "fixed" ? "fixed" : "sticky",
        shownHidden && "-translate-y-[calc(100%+8px)]",
        headerClassName
      )}
    >
      <div className={cn("relative mx-auto max-w-6xl origin-top transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.1,1)] motion-reduce:transition-none", condensed && "scale-[0.96]")}>
        {/* Both looks are drawn; the one in use fades in over the other. */}
        {(["solid", "glass", "ink"] as const)
          .filter((v) => v === variant || v === condensedVariant)
          .map((v) => (
            <span
              key={v}
              aria-hidden
              className={cn("pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300 motion-reduce:transition-none", SURFACE[v], v === look ? "opacity-100" : "opacity-0")}
            />
          ))}
        <Navbar
          variant={look}
          {...props}
          className={cn("relative bg-transparent shadow-none ring-0 backdrop-blur-none backdrop-saturate-100 transition-colors duration-300", TEXT[look], className)}
        >
          {children}
        </Navbar>
        {progress ? (
          <span aria-hidden className="pointer-events-none absolute inset-x-6 bottom-0 h-0.5 overflow-hidden rounded-full">
            <span ref={bar} className="block h-full origin-left rounded-full bg-primary" style={{ transform: "scaleX(0)" }} />
          </span>
        ) : null}
      </div>
    </header>
  )
}

/**
 * The id of the section in view: the last one whose top has passed `offset` px from the top of
 * the viewport (set it a little below the navbar). Pass ids in page order.
 */
export function useScrollSpy(ids: readonly string[], offset = 120) {
  const [active, setActive] = React.useState<string | null>(null)
  const key = ids.join("|")
  const idsRef = React.useRef(ids)
  idsRef.current = ids
  useScrollFrame(() => {
    const sections = idsRef.current.flatMap((id) => {
      const el = document.getElementById(id)
      return el ? [{ id, top: el.getBoundingClientRect().top }] : []
    })
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
    setActive(activeSection(sections, offset, atBottom))
  })
  // Re-run once when the list of ids changes.
  React.useEffect(() => {
    window.dispatchEvent(new Event("scroll"))
  }, [key])
  return active
}
