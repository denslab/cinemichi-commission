"use client"

import * as React from "react"
import { Tabs as TabsPrimitive } from "radix-ui"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { useDrag, useReducedMotion, useSpring } from "../motion-kit/hooks"
import { SPRINGS } from "../motion-kit/spring"

/*
 * Tabs that move.
 *  - The active marker (a raised pill, or an underline) slides and stretches to the new tab.
 *  - Tabs that do not fit scroll sideways, with fading edges, arrow buttons and the
 *    active tab kept in view.
 *  - Panels slide in from the side of the tab you came from. Wrapped in
 *    <AnimatedTabsPanels>, they can be swiped on touch screens.
 * Keyboard behaviour (arrows, Home, End) and roles come from Radix Tabs.
 * Needs motion-kit/motion.css for the panel slide.
 */

// "cells" is a Commission addition: equal cells split by hairlines; the marker is a solid ink cell.
// Inactive hover uses a translucent fill so the sliding marker stays visible behind it.
type Variant = "pill" | "line" | "cells" | "folder" | "avatar"

interface Ctx {
  value: string
  setValue: (v: string) => void
  list: React.RefObject<HTMLDivElement | null>
  direction: 1 | -1 | 0
  variant: Variant
  setVariant: (v: Variant) => void
}
const TabsCtx = React.createContext<Ctx | null>(null)
const useTabs = () => {
  const ctx = React.useContext(TabsCtx)
  if (!ctx) throw new Error("Animated tabs parts must be inside <AnimatedTabs>")
  return ctx
}

const order = (list: HTMLElement | null) =>
  list ? [...list.querySelectorAll<HTMLElement>("[data-slot=animated-tabs-trigger]:not([data-disabled])")].map((el) => el.dataset.value ?? "") : []

function AnimatedTabs({
  value: controlled,
  defaultValue,
  onValueChange,
  className,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  const [inner, setInner] = React.useState(defaultValue ?? "")
  const value = controlled ?? inner
  const list = React.useRef<HTMLDivElement>(null)
  const [direction, setDirection] = React.useState<1 | -1 | 0>(0)
  const [variant, setVariant] = React.useState<Variant>("pill")

  const setValue = React.useCallback(
    (next: string) => {
      const o = order(list.current)
      const from = o.indexOf(value)
      const to = o.indexOf(next)
      setDirection(from < 0 || to < 0 || from === to ? 0 : to > from ? 1 : -1)
      if (controlled === undefined) setInner(next)
      onValueChange?.(next)
    },
    [value, controlled, onValueChange]
  )

  return (
    <TabsCtx.Provider value={{ value, setValue, list, direction, variant, setVariant }}>
      <TabsPrimitive.Root
        data-slot="animated-tabs"
        value={value}
        onValueChange={setValue}
        className={cn("flex min-w-0 flex-col gap-4", className)}
        {...props}
      >
        {children}
      </TabsPrimitive.Root>
    </TabsCtx.Provider>
  )
}

function AnimatedTabsList({
  variant = "pill",
  className,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { variant?: Variant }) {
  const { value, list, setVariant } = useTabs()
  const reduced = useReducedMotion()
  const marker = React.useRef<HTMLSpanElement>(null)
  const width = React.useRef(0)
  const [edges, setEdges] = React.useState({ start: false, end: false })

  React.useLayoutEffect(() => {
    setVariant(variant)
  }, [variant, setVariant])

  const x = useSpring((v) => {
    if (marker.current) marker.current.style.transform = `translateX(${v}px)`
  }, 0, SPRINGS.snappy)
  const w = useSpring((v) => {
    width.current = v
    if (marker.current) marker.current.style.width = `${v}px`
  }, 0, SPRINGS.snappy)

  const place = React.useCallback(
    (animate: boolean) => {
      const el = list.current?.querySelector<HTMLElement>("[data-slot=animated-tabs-trigger][data-state=active]")
      if (!el || !marker.current) return
      marker.current.style.opacity = "1"
      if (animate && width.current) {
        x.to(el.offsetLeft)
        w.to(el.offsetWidth)
      } else {
        x.set(el.offsetLeft)
        w.set(el.offsetWidth)
      }
    },
    [list, x, w]
  )

  const updateEdges = React.useCallback(() => {
    const el = list.current
    if (!el) return
    const start = el.scrollLeft > 1
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }))
  }, [list])

  // Move the marker and bring the active tab into view.
  React.useLayoutEffect(() => {
    place(true)
    const el = list.current
    const active = el?.querySelector<HTMLElement>("[data-slot=animated-tabs-trigger][data-state=active]")
    if (el && active) {
      const left = active.offsetLeft - 32
      const right = active.offsetLeft + active.offsetWidth + 32 - el.clientWidth
      const target = el.scrollLeft > left ? left : el.scrollLeft < right ? right : null
      if (target !== null) {
        el.scrollTo({ left: target, behavior: reduced ? "auto" : "smooth" })
      }
    }
  }, [value, place, list, reduced])

  React.useLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      place(false)
      updateEdges()
    })
    ro.observe(el)
    for (const t of el.querySelectorAll("[data-slot=animated-tabs-trigger]")) ro.observe(t)
    return () => ro.disconnect()
  }, [list, place, updateEdges])

  const nudge = (dir: 1 | -1) => {
    const el = list.current
    if (el) {
      el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" })
    }
  }

  const fade = `linear-gradient(to right, ${edges.start ? "transparent 0, black 40px" : "black 0"}, ${edges.end ? "black calc(100% - 40px), transparent 100%" : "black 100%"})`

  return (
    <div data-slot="animated-tabs-list-frame" className={cn("relative flex min-w-0 items-center", variant === "line" && "border-b border-border")}>
      <TabsPrimitive.List
        ref={list}
        data-slot="animated-tabs-list"
        data-variant={variant}
        onScroll={updateEdges}
        style={{ maskImage: fade, WebkitMaskImage: fade }}
        className={cn(
          "relative flex min-w-0 items-center overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          variant === "pill" && "h-10 w-fit max-w-full gap-0.5 rounded-full bg-muted p-1 ring-1 ring-inset ring-border/60",
          variant === "line" && "-mb-px h-10 gap-5",
          variant === "cells" && "h-12 w-full gap-0 divide-x divide-border",
          // Folder: tabs keep their width on phones and the row scrolls; from sm they share the width.
          variant === "folder" && "h-12 w-full items-end gap-0.5",
          // Avatar: a row of circles; room above and below for the focus ring.
          variant === "avatar" && "w-full gap-2 py-1",
          className
        )}
        {...props}
      >
        <span
          ref={marker}
          aria-hidden
          style={{ opacity: 0 }}
          className={cn(
            "pointer-events-none absolute left-0 will-change-transform",
            variant === "pill" && "inset-y-1 rounded-full bg-card shadow-[0_1px_2px_rgb(15_23_22/0.08),0_2px_8px_-2px_rgb(15_23_22/0.1)]",
            variant === "line" && "bottom-0 h-0.5 rounded-full bg-foreground",
            variant === "cells" && "inset-y-0 bg-rail",
            (variant === "folder" || variant === "avatar") && "hidden"
          )}
        />
        {children}
      </TabsPrimitive.List>
      {edges.start && variant !== "folder" && variant !== "avatar" && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => nudge(-1)}
          className="absolute left-0 grid size-8 place-content-center rounded-full bg-card text-muted-foreground shadow-panel ring-1 ring-border/70 hover:text-foreground [&_svg]:size-4"
        >
          <ChevronLeftIcon />
        </button>
      )}
      {edges.end && variant !== "folder" && variant !== "avatar" && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => nudge(1)}
          className="absolute right-0 grid size-8 place-content-center rounded-full bg-card text-muted-foreground shadow-panel ring-1 ring-border/70 hover:text-foreground [&_svg]:size-4"
        >
          <ChevronRightIcon />
        </button>
      )}
    </div>
  )
}

function AnimatedTabsTrigger({ className, value, children, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const { variant } = useTabs()
  return (
    <TabsPrimitive.Trigger
      data-slot="animated-tabs-trigger"
      data-value={value}
      data-radius={variant === "folder" || variant === "avatar" ? "" : undefined}
      value={value}
      className={cn(
        "relative z-10 inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap text-sm font-semibold text-muted-foreground transition-colors duration-200 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
        variant === "pill" && "h-full rounded-full px-3.5",
        variant === "line" && "h-full rounded-sm px-0.5",
        variant === "cells" &&
          "h-full min-w-0 flex-1 px-1.5 text-[13px] font-medium text-foreground/80 hover:bg-tiffany/35 hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground sm:px-4 sm:text-sm",
        // Folder index tabs, after the brand's folder mark: a rounded tip on the left
        // (::before) and a slanted, rounded shoulder on the right (::after, skewed).
        // The open tab rises, carries a Tiffany label strip and shares the panel's
        // fill below it. The only element allowed a radius (data-radius, theme.css).
        variant === "folder" &&
          cn(
            // Shape: rounded tip (::before) + slanted shoulder (::after); both read --tab-fill.
            "isolate h-10 min-w-0 flex-none justify-start bg-transparent pl-3.5 pr-8 text-sm font-medium sm:flex-1 text-foreground/75 [--tab-fill:var(--secondary)] focus-visible:ring-inset",
            "before:absolute before:inset-y-0 before:left-0 before:right-7 before:-z-5 before:rounded-tl-[9px] before:bg-(--tab-fill)",
            "after:absolute after:inset-y-0 after:right-[18px] after:-z-10 after:w-9 after:origin-top after:skew-x-[20deg] after:rounded-tr-[9px] after:bg-(--tab-fill)",
            "sm:pl-4 sm:pr-10",
            // Tiffany label strip: always present, 0px tall until open, so it grows instead of popping.
            "before:shadow-[inset_0_0_0_var(--tiffany)] after:shadow-[inset_0_0_0_var(--tiffany)] data-[state=active]:before:shadow-[inset_0_3px_0_var(--tiffany)] data-[state=active]:after:shadow-[inset_0_3px_0_var(--tiffany)]",
            // Open tab rises 8px; the label keeps its place (pt-2 matches the rise).
            "data-[state=active]:h-12 data-[state=active]:pt-2 data-[state=active]:text-foreground data-[state=active]:[--tab-fill:var(--surface)]",
            "hover:text-foreground hover:[--tab-fill:color-mix(in_oklab,var(--tiffany)_40%,var(--lychee))]",
            // One motion: rise, fill and strip together, 240ms ease-out; still under reduced motion.
            "transition-[height,padding-top,color] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] before:transition-[background-color,box-shadow] before:duration-240 after:transition-[background-color,box-shadow] after:duration-240",
            "motion-reduce:transition-none motion-reduce:before:transition-none motion-reduce:after:transition-none"
          ),
        // Avatar: a circle holding the member's initial. Hover, focus or the open tab
        // widen it into a pill and the rest of the name slides out after the initial
        // (AnimatedTabsReveal). Allowed its radius via data-radius (theme.css).
        variant === "avatar" &&
          cn(
            "group/avatar h-11 min-w-11 gap-0 rounded-full px-0 text-[15px] font-medium text-foreground/80 ring-1 ring-inset ring-graphite/25",
            "hover:bg-tiffany/45 hover:px-4 hover:text-foreground hover:ring-transparent focus-visible:px-4 focus-visible:ring-2 focus-visible:ring-ring",
            "data-[state=active]:bg-graphite data-[state=active]:px-4 data-[state=active]:text-lychee data-[state=active]:ring-graphite",
            "transition-[padding,background-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          ),
        className
      )}
      {...props}
    >
      {children}
      {variant === "folder" && (
        <>
          {/* Concave fillets: where the open tab meets the panel the corner curves out
              instead of meeting at a right angle. Hidden on the outer tabs, whose
              edge lines up with the panel's own edge. */}
          <span
            aria-hidden
            className="pointer-events-none absolute -left-[9px] bottom-0 size-[9px] bg-[radial-gradient(circle_at_0_0,transparent_9px,var(--surface)_9.5px)] opacity-0 transition-opacity duration-240 in-data-[state=active]:opacity-100 motion-reduce:transition-none [button:first-of-type>&]:hidden"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -right-[9px] bottom-0 size-[9px] bg-[radial-gradient(circle_at_100%_0,transparent_9px,var(--surface)_9.5px)] opacity-0 transition-opacity duration-240 in-data-[state=active]:opacity-100 motion-reduce:transition-none [button:last-of-type>&]:hidden"
          />
        </>
      )}
    </TabsPrimitive.Trigger>
  )
}

/**
 * For the avatar variant: what follows the initial. Zero wide at rest, it opens to
 * its own width (a 0fr → 1fr grid column, so no measuring) on hover, focus or
 * when the tab is open.
 */
function AnimatedTabsReveal({ className, children, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/avatar:grid-cols-[1fr] group-focus-visible/avatar:grid-cols-[1fr] group-data-[state=active]/avatar:grid-cols-[1fr] motion-reduce:transition-none",
        className
      )}
      {...props}
    >
      <span className="flex min-w-0 items-baseline overflow-hidden">{children}</span>
    </span>
  )
}

function AnimatedTabsCount({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn("text-xs font-medium tabular-nums text-muted-foreground", className)} {...props} />
}

function AnimatedTabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  const { direction } = useTabs()
  return (
    <TabsPrimitive.Content
      data-slot="animated-tabs-content"
      className={cn(
        "min-w-0 flex-1 outline-none",
        direction === 1 && "animate-[dens-slide-from-right_260ms_cubic-bezier(0.16,1,0.3,1)]",
        direction === -1 && "animate-[dens-slide-from-left_260ms_cubic-bezier(0.16,1,0.3,1)]",
        className
      )}
      {...props}
    />
  )
}

/**
 * Wrap the panels to switch tabs by swiping. Touch only by default, so a mouse can
 * still select text; pass swipe="always" to allow mouse drags too.
 */
function AnimatedTabsPanels({ className, swipe = "touch", ...props }: React.ComponentProps<"div"> & { swipe?: "touch" | "always" | "off" }) {
  const { value, setValue, list } = useTabs()
  const ref = React.useRef<HTMLDivElement>(null)
  const pan = useSpring((v) => {
    if (ref.current) ref.current.style.transform = v ? `translateX(${v}px)` : ""
  })
  useDrag(ref, {
    axis: "x",
    enabled: swipe !== "off",
    shouldStart: (e) => swipe === "always" || e.pointerType === "touch",
    onStart: () => pan.stop(),
    onMove: ({ dx }) => {
      const o = order(list.current)
      const i = o.indexOf(value)
      const edge = (dx > 0 && i <= 0) || (dx < 0 && i >= o.length - 1)
      pan.set(edge ? dx * 0.2 : dx * 0.6)
    },
    onEnd: ({ dx, vx }) => {
      const o = order(list.current)
      const i = o.indexOf(value)
      const go = Math.abs(dx) > 64 || Math.abs(vx) > 500 ? (dx < 0 ? 1 : -1) : 0
      const next = o[i + go]
      if (go && next !== undefined) {
        pan.set(0)
        setValue(next)
      } else pan.to(0, { velocity: vx })
    },
    onCancel: () => pan.to(0),
  })
  return <div ref={ref} data-slot="animated-tabs-panels" className={cn("min-w-0 touch-pan-y", className)} {...props} />
}

export { AnimatedTabs, AnimatedTabsList, AnimatedTabsTrigger, AnimatedTabsCount,
  AnimatedTabsReveal, AnimatedTabsContent, AnimatedTabsPanels }
