/**
 * Turns CSS colours into the [r, g, b, a] (0 to 1) the shaders take. Any CSS colour works, including theme tokens
 * such as `var(--brand)`, `oklch(...)` and `color-mix(...)`: the browser resolves it on the element, so the effect
 * follows the theme the element sits in.
 */

export type Vec4 = [number, number, number, number]

const TRANSPARENT: Vec4 = [0, 0, 0, 0]

/** Parses `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`/`rgba()` (comma or space syntax) and `color(srgb ...)`. */
export function parseColor(input: string): Vec4 | null {
  const s = input.trim().toLowerCase()
  if (s === "transparent") return [...TRANSPARENT]
  const hex = /^#([0-9a-f]{3,8})$/.exec(s)
  if (hex) {
    let h = hex[1]
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("")
    if (h.length !== 6 && h.length !== 8) return null
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255
    return [n(0), n(2), n(4), h.length === 8 ? n(6) : 1]
  }
  const fn = /^(rgba?|color)\((.*)\)$/.exec(s)
  if (!fn) return null
  let body = fn[2].trim()
  let space = "srgb"
  if (fn[1] === "color") {
    const parts = body.split(/\s+/)
    space = parts.shift() ?? ""
    body = parts.join(" ")
    if (space !== "srgb") return null
  }
  const [rgbPart, alphaPart] = body.includes("/") ? body.split("/") : [body, undefined]
  const nums = rgbPart.split(/[\s,]+/).filter(Boolean)
  let alpha = alphaPart
  if (nums.length === 4 && alpha === undefined) alpha = nums.pop()
  if (nums.length !== 3) return null
  const channel = (v: string) => {
    if (v.endsWith("%")) return parseFloat(v) / 100
    const n = parseFloat(v)
    return fn[1] === "color" ? n : n / 255
  }
  const a = alpha === undefined ? 1 : alpha.trim().endsWith("%") ? parseFloat(alpha) / 100 : parseFloat(alpha)
  const out = [...nums.map(channel), a] as Vec4
  return out.some((v) => Number.isNaN(v)) ? null : (out.map((v) => Math.min(1, Math.max(0, v))) as Vec4)
}

let probeCanvas: CanvasRenderingContext2D | null = null

/** Paints the colour on a 1x1 canvas and reads it back: works for oklch, lab and other spaces the parser skips. */
function readThroughCanvas(color: string): Vec4 | null {
  if (typeof document === "undefined") return null
  probeCanvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  const ctx = probeCanvas
  if (!ctx) return null
  ctx.canvas.width = ctx.canvas.height = 1
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = "#000"
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  if (a === 0) return [0, 0, 0, 0]
  // getImageData returns un-premultiplied values
  return [r / 255, g / 255, b / 255, a / 255]
}

/**
 * Resolves a CSS colour on `el` (so `var(--token)` reads the element's own theme) and returns it as RGBA 0 to 1.
 * Unknown values come back transparent rather than throwing.
 */
export function resolveColor(color: string, el: Element | null): Vec4 {
  const direct = parseColor(color)
  if (direct) return direct
  if (!el || typeof getComputedStyle === "undefined") return [...TRANSPARENT]
  const probe = el.ownerDocument.createElement("span")
  probe.style.display = "none"
  probe.style.color = color
  el.appendChild(probe)
  const computed = getComputedStyle(probe).color
  probe.remove()
  return parseColor(computed) ?? readThroughCanvas(computed) ?? [...TRANSPARENT]
}

/** Relative luminance (WCAG) of an sRGB colour, ignoring alpha. */
export function luminance([r, g, b]: Vec4): number {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
