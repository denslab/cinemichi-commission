/* Scroll rules for SmartNavbar, kept apart from React so they can be tested. */

export interface HideState {
  hidden: boolean
  /** Scroll position where the current direction began. */
  anchor: number
  /** Last direction: 1 down, -1 up, 0 none yet. */
  dir: 1 | -1 | 0
}

export interface HideOptions {
  /** Pixels to travel in one direction before hiding or showing. Default 12. */
  threshold?: number
  /** Always shown above this scroll position. Default 64. */
  revealTop?: number
}

export const initialHide: HideState = { hidden: false, anchor: 0, dir: 0 }

/**
 * The next hide state for a new scroll position. Hides after travelling `threshold` px down,
 * shows after `threshold` px up, and is always shown near the top. Small jitters do nothing.
 */
export function nextHide(state: HideState, y: number, lastY: number, { threshold = 12, revealTop = 64 }: HideOptions = {}): HideState {
  if (y <= revealTop) return { hidden: false, anchor: y, dir: 0 }
  const dy = y - lastY
  if (dy === 0) return state
  const dir: 1 | -1 = dy > 0 ? 1 : -1
  const anchor = dir === state.dir ? state.anchor : lastY
  const travelled = Math.abs(y - anchor)
  let hidden = state.hidden
  if (travelled >= threshold) hidden = dir === 1
  if (hidden === state.hidden && anchor === state.anchor && dir === state.dir) return state
  return { hidden, anchor, dir }
}

/**
 * The section the reader is in: the last one whose top has passed `line` (px from the viewport
 * top). Before the first section, null. At the very bottom of the page, the last section, so a
 * short final section can still be marked.
 */
export function activeSection(sections: readonly { id: string; top: number }[], line: number, atBottom = false): string | null {
  if (!sections.length) return null
  if (atBottom) return sections[sections.length - 1].id
  let current: string | null = null
  for (const s of sections) if (s.top <= line) current = s.id
  return current
}

/** Reading progress from 0 to 1 for a scroll position. */
export function progressAt(y: number, scrollHeight: number, viewport: number) {
  const max = scrollHeight - viewport
  return max <= 0 ? 0 : Math.min(1, Math.max(0, y / max))
}
