/* Masonry geometry, kept apart from React so it can be tested. */

export interface MasonryLayout {
  columns: number
  columnWidth: number
  /** Top-left of each item, in item order. */
  positions: { x: number; y: number; column: number }[]
  /** Height of the tallest column, gaps included. */
  height: number
}

/** How many columns fit: at least 1, at most `max`, each no narrower than `minWidth`. */
export function columnsFor(width: number, minWidth: number, gap: number, max = 6) {
  if (width <= 0) return 1
  return Math.max(1, Math.min(max, Math.floor((width + gap) / (minWidth + gap))))
}

/**
 * Places each item in the shortest column so far (leftmost on a tie), in order.
 * Order is kept for reading and keyboard; only the column changes.
 */
export function layoutMasonry(heights: readonly number[], width: number, columns: number, gap: number): MasonryLayout {
  const cols = Math.max(1, columns)
  const columnWidth = Math.max(0, (width - gap * (cols - 1)) / cols)
  const tops = new Array<number>(cols).fill(0)
  const positions = heights.map((h) => {
    let c = 0
    for (let i = 1; i < cols; i++) if (tops[i] < tops[c] - 0.5) c = i
    const pos = { x: c * (columnWidth + gap), y: tops[c], column: c }
    tops[c] += h + gap
    return pos
  })
  const tallest = Math.max(0, ...tops)
  return { columns: cols, columnWidth, positions, height: heights.length ? tallest - gap : 0 }
}

/** Indexes of items that overlap the band [top, bottom], in order. */
export function visibleIndexes(layout: MasonryLayout, heights: readonly number[], top: number, bottom: number) {
  const out: number[] = []
  layout.positions.forEach((p, i) => {
    if (p.y + heights[i] >= top && p.y <= bottom) out.push(i)
  })
  return out
}

/** True when the bottom of the viewport is within `threshold` px of the shortest column's end. */
export function nearEnd(layout: MasonryLayout, heights: readonly number[], viewportBottom: number, threshold: number) {
  if (!layout.positions.length) return true
  const ends = new Array<number>(layout.columns).fill(0)
  layout.positions.forEach((p, i) => {
    ends[p.column] = Math.max(ends[p.column], p.y + heights[i])
  })
  return viewportBottom + threshold >= Math.min(...ends)
}
