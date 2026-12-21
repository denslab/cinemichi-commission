"use client"

import * as React from "react"
import { BookmarkIcon, LoaderCircleIcon, RotateCwIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { skeletonVariants } from "@/components/ui/skeleton"
import { useElementSize } from "../motion-kit/hooks"
import { columnsFor, layoutMasonry, nearEnd, visibleIndexes } from "./layout"

export * from "./layout"

/*
 * MasonryFeed: a masonry feed that stays fast with thousands of items. Items go into the shortest
 * column, only those near the viewport are in the DOM, and each one is measured once it renders.
 * Near the end it calls loadMore; while that runs, skeleton tiles hold the next places so nothing
 * jumps when the items arrive. A failed load shows Retry in place.
 *
 * SaveToggle: a bookmark button that flips at once and flips back if saving fails.
 */

export interface MasonryFeedProps<T> {
  items: readonly T[]
  getKey: (item: T) => string
  renderItem: (item: T, index: number) => React.ReactNode
  /** A first guess at an item's height for a column width; measured heights replace it. */
  estimateHeight: (item: T, columnWidth: number) => number
  /** Narrowest column before one is dropped. Default 240. */
  minColumnWidth?: number
  maxColumns?: number
  /** Space between items, in px. Default 16. */
  gap?: number
  /** More items exist. */
  hasMore?: boolean
  /** Loads and appends the next page. Throw to show Retry. */
  loadMore?: () => Promise<unknown>
  /** Skeleton tiles shown while a page loads. Default: one row's worth, at least 3. */
  skeletons?: number
  /** Height of a skeleton tile for a column width. Default 1.25 times the width. */
  skeletonHeight?: (columnWidth: number, index: number) => number
  /** Pixels above and below the viewport to keep rendered. Default 800. */
  overscan?: number
  /** Accessible name for the feed. */
  "aria-label"?: string
  /** Shown when there are no items and nothing more to load. */
  empty?: React.ReactNode
  /** Shown under the last item when hasMore is false. */
  end?: React.ReactNode
  className?: string
}

export function MasonryFeed<T>({
  items,
  getKey,
  renderItem,
  estimateHeight,
  minColumnWidth = 240,
  maxColumns = 5,
  gap = 16,
  hasMore = false,
  loadMore,
  skeletons,
  skeletonHeight = (w, i) => Math.round(w * (i % 2 ? 1.05 : 1.35)),
  overscan = 800,
  empty,
  end,
  className,
  ...rest
}: MasonryFeedProps<T>) {
  const box = React.useRef<HTMLDivElement>(null)
  const { width } = useElementSize(box)
  const [measured, setMeasured] = React.useState<Record<string, number>>({})
  const [band, setBand] = React.useState({ top: 0, bottom: 1200 })
  const [loading, setLoading] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const loadingRef = React.useRef(false)

  const columns = columnsFor(width, minColumnWidth, gap, maxColumns)
  const columnWidth = (width - gap * (columns - 1)) / columns
  const skeletonCount = loading ? (skeletons ?? Math.max(3, columns)) : 0

  const heights = React.useMemo(() => {
    const h = items.map((it) => measured[getKey(it)] ?? estimateHeight(it, columnWidth))
    for (let i = 0; i < skeletonCount; i++) h.push(skeletonHeight(columnWidth, items.length + i))
    return h
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, measured, columnWidth, skeletonCount])

  const layout = React.useMemo(() => layoutMasonry(heights, width, columns, gap), [heights, width, columns, gap])

  // Which part of the feed is near the viewport, in the feed's own coordinates.
  React.useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const el = box.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const top = -r.top - overscan
      const bottom = -r.top + window.innerHeight + overscan
      setBand((b) => (Math.abs(b.top - top) < 40 && Math.abs(b.bottom - bottom) < 40 ? b : { top, bottom }))
    }
    const on = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", on, { passive: true })
    window.addEventListener("resize", on)
    return () => {
      window.removeEventListener("scroll", on)
      window.removeEventListener("resize", on)
      cancelAnimationFrame(frame)
    }
  }, [overscan])

  const load = React.useCallback(async () => {
    if (!loadMore || loadingRef.current) return
    loadingRef.current = true
    setFailed(false)
    setLoading(true)
    try {
      await loadMore()
    } catch {
      setFailed(true)
    } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }, [loadMore])

  // Load the next page when the shortest column ends near the viewport.
  React.useEffect(() => {
    if (!hasMore || failed || loading || !width) return
    if (nearEnd(layout, heights, band.bottom - overscan, overscan)) load()
  }, [hasMore, failed, loading, width, layout, heights, band, overscan, load])

  // Measure what is rendered; one observer for all items.
  const observer = React.useRef<ResizeObserver | null>(null)
  React.useEffect(() => {
    observer.current = new ResizeObserver((entries) => {
      setMeasured((m) => {
        let next = m
        for (const e of entries) {
          const key = (e.target as HTMLElement).dataset.key
          const h = e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height
          if (key && h && Math.abs((m[key] ?? -1) - h) > 0.5) {
            if (next === m) next = { ...m }
            next[key] = h
          }
        }
        return next
      })
    })
    return () => observer.current?.disconnect()
  }, [])
  const watch = React.useCallback((el: HTMLDivElement | null) => {
    if (el) observer.current?.observe(el)
  }, [])

  const shown = width ? visibleIndexes(layout, heights, band.top, band.bottom) : []

  if (!items.length && !hasMore && !loading) return <div className={cn("grid min-h-40 place-content-center text-sm text-muted-foreground", className)}>{empty ?? "Nothing here yet."}</div>

  return (
    <div className={cn("grid gap-6", className)}>
      <div ref={box} role="feed" aria-label={rest["aria-label"]} aria-busy={loading} className="relative" style={{ height: layout.height }}>
        {shown.map((i) => {
          const p = layout.positions[i]
          const style: React.CSSProperties = { width: columnWidth, transform: `translate(${p.x}px, ${p.y}px)` }
          if (i >= items.length)
            return <div key={`skeleton-${i}`} aria-hidden className={cn(skeletonVariants({ variant: "shimmer" }), "absolute left-0 top-0 rounded-[18px]")} style={{ ...style, height: heights[i] }} />
          const item = items[i]
          const key = getKey(item)
          return (
            <div
              key={key}
              ref={watch}
              data-key={key}
              role="article"
              aria-posinset={i + 1}
              aria-setsize={hasMore ? -1 : items.length}
              className="absolute left-0 top-0 motion-safe:animate-[dens-feed-in_260ms_ease-out]"
              style={style}
            >
              {renderItem(item, i)}
            </div>
          )
        })}
      </div>
      {failed ? (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-3 text-sm">
          <span className="text-muted-foreground">The next posts did not load.</span>
          <Button variant="outline" size="sm" onClick={load}>
            <RotateCwIcon />
            Retry
          </Button>
        </div>
      ) : loading ? (
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <LoaderCircleIcon aria-hidden className="size-4 animate-spin" />
          Loading more
        </p>
      ) : !hasMore && items.length ? (
        <p className="text-center text-sm text-muted-foreground">{end ?? "You are all caught up."}</p>
      ) : null}
      <style>{"@keyframes dens-feed-in{from{opacity:0}}"}</style>
    </div>
  )
}

/* ---------- Optimistic toggle ---------- */

/**
 * A boolean that changes the moment it is toggled and goes back if `commit` throws.
 * Returns the value to show, the toggle, and whether a save is running.
 */
export function useOptimisticToggle(value: boolean, commit: (next: boolean) => Promise<unknown>, onError?: (error: unknown, attempted: boolean) => void) {
  const [pending, setPending] = React.useState<boolean | null>(null)
  const seq = React.useRef(0)
  const toggle = async () => {
    const next = !(pending ?? value)
    const mine = ++seq.current
    setPending(next)
    try {
      await commit(next)
    } catch (e) {
      if (mine === seq.current) onError?.(e, next)
    } finally {
      // The parent's value takes over once the save settles; a later toggle wins over an older one.
      if (mine === seq.current) setPending(null)
    }
  }
  return [pending ?? value, toggle, pending !== null] as const
}

export interface SaveToggleProps extends Omit<React.ComponentProps<"button">, "onClick" | "onError"> {
  saved: boolean
  /** Saves or unsaves. Throw to put the button back. */
  onSavedChange: (saved: boolean) => Promise<unknown>
  onError?: (error: unknown, attempted: boolean) => void
  /** What is saved, for the button's name: "Save Gayo Natural". */
  label: string
}

export function SaveToggle({ saved, onSavedChange, onError, label, className, ...props }: SaveToggleProps) {
  const [shown, toggle, busy] = useOptimisticToggle(saved, onSavedChange, onError)
  return (
    <button
      type="button"
      {...props}
      aria-pressed={shown}
      aria-label={`Save ${label}`}
      data-busy={busy ? "" : undefined}
      onClick={toggle}
      className={cn(
        "grid size-9 place-content-center rounded-full bg-card/90 text-foreground shadow-panel outline-none ring-1 ring-border/60 backdrop-blur transition-[transform,background-color,color] active:scale-90 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:ring-primary [&_svg]:size-4",
        className
      )}
    >
      <BookmarkIcon aria-hidden className={cn("transition-transform", shown && "fill-current motion-safe:animate-[dens-save-pop_260ms_ease-out]")} />
      <style>{"@keyframes dens-save-pop{40%{transform:scale(1.3)}}"}</style>
    </button>
  )
}
