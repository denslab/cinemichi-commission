/**
 * ShaderCanvas: the WebGL2 runtime every effect in the kit draws with.
 *
 * Written for Dens-UI Pro after the ShaderMount runtime in paper-design/shaders (Apache-2.0,
 * packages/shaders/src/shader-mount.ts). Changes by Denslab: a React component instead of a class; colours are
 * CSS values resolved on the element and read again when the theme changes; drawing stops while the element is off
 * screen, the tab is hidden or the visitor asks for reduced motion; a plain background stands in when WebGL2 is
 * missing; pictures are uploaded as textures only once they have decoded. See LICENSE-APACHE.txt and NOTICE.txt in this folder.
 */
import * as React from "react"

import { cn } from "@/lib/utils"
import { resolveColor, type Vec4 } from "./color"
import { vertexShader } from "./glsl"

export type UniformValue = number | boolean | readonly number[]

/** What a sampler can read: a decoded <img> or a canvas drawn in code */
export type TextureSource = HTMLImageElement | HTMLCanvasElement

export function textureAspect(src: TextureSource): number {
  return src instanceof HTMLImageElement ? src.naturalWidth / src.naturalHeight : src.width / src.height
}

/** How the graphic sits in the canvas. Pattern effects default to `fit: "none"`, object effects to `"contain"`. */
export interface EffectSizing {
  fit?: "none" | "contain" | "cover"
  /** Zoom, 1 = natural size */
  scale?: number
  /** Degrees */
  rotation?: number
  /** Shift of the centre, -1 to 1 */
  offsetX?: number
  offsetY?: number
  originX?: number
  originY?: number
  /** Virtual size before fitting, in CSS pixels; 0 follows the canvas */
  worldWidth?: number
  worldHeight?: number
}

const FIT = { none: 0, contain: 1, cover: 2 } as const

export function sizingUniforms(s: EffectSizing, fallbackFit: EffectSizing["fit"] = "none"): Record<string, number> {
  return {
    u_fit: FIT[s.fit ?? fallbackFit ?? "none"],
    u_scale: s.scale ?? 1,
    u_rotation: s.rotation ?? 0,
    u_offsetX: s.offsetX ?? 0,
    u_offsetY: s.offsetY ?? 0,
    u_originX: s.originX ?? 0.5,
    u_originY: s.originY ?? 0.5,
    u_worldWidth: s.worldWidth ?? 0,
    u_worldHeight: s.worldHeight ?? 0,
  }
}

export interface ShaderCanvasProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "color"> {
  /** GLSL ES 3.00 fragment shader */
  fragmentShader: string
  /** Numbers, booleans and vec2/3/4 arrays, by uniform name */
  uniforms: Record<string, UniformValue>
  /** CSS colours by uniform name (vec4), resolved on this element so theme tokens work */
  colors?: Record<string, string>
  /**
   * Decoded pictures by sampler name (see `useEffectImage`). Each one also sets `<name>AspectRatio`. While any
   * entry is null nothing is drawn and the fallback colour shows.
   */
  images?: Record<string, TextureSource | null>
  /** Uniforms worked out from the resolved colours at draw time, for example an automatic invert */
  derive?: (colors: Record<string, Vec4>) => Record<string, UniformValue>
  /** Animation speed, 0 = still. Reduced motion always shows a still frame. */
  speed?: number
  /** Starting time in milliseconds, for a fixed still frame */
  frame?: number
  /** Upper bound for the device pixel ratio, default 2 */
  maxPixelRatio?: number
  /** Shown as a CSS background when WebGL2 is not available */
  fallbackColor?: string
  /** Gives the canvas an image role and this name; without it the effect is decorative and hidden from readers */
  label?: string
}

const MAX_PIXELS = 1920 * 1080 * 4

/** Drops undefined entries, so explicit props can be spread over a preset. */
export function withoutUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>
}

function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    (cb) => {
      if (typeof matchMedia === "undefined") return () => {}
      const mq = matchMedia("(prefers-reduced-motion: reduce)")
      mq.addEventListener("change", cb)
      return () => mq.removeEventListener("change", cb)
    },
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  )
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("Dens-UI effects: shader did not compile", gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function link(gl: WebGL2RenderingContext, fragmentSource: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, vertexShader)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
  if (!vs || !fs) return null
  const program = gl.createProgram()
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Dens-UI effects: program did not link", gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }
  return program
}

function setUniform(gl: WebGL2RenderingContext, loc: WebGLUniformLocation, value: UniformValue) {
  if (typeof value === "number") gl.uniform1f(loc, value)
  else if (typeof value === "boolean") gl.uniform1f(loc, value ? 1 : 0)
  else if (value.length === 2) gl.uniform2fv(loc, value)
  else if (value.length === 3) gl.uniform3fv(loc, value)
  else if (value.length === 4) gl.uniform4fv(loc, value)
}

export function ShaderCanvas({
  fragmentShader,
  uniforms,
  colors,
  images,
  derive,
  speed = 0,
  frame = 0,
  maxPixelRatio = 2,
  fallbackColor,
  label,
  className,
  style,
  children,
  ...rest
}: ShaderCanvasProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()
  const [failed, setFailed] = React.useState(false)
  const [contextKey, setContextKey] = React.useState(0)

  // Everything the draw loop reads, kept in a ref so prop changes never rebuild the GL program.
  const live = React.useRef({
    uniforms,
    colors: {} as Record<string, Vec4>,
    images,
    derive,
    speed: reduced ? 0 : speed,
    time: frame,
    visible: true,
    requestDraw: () => {},
    syncLoop: () => {},
  })
  live.current.uniforms = uniforms
  live.current.images = images
  live.current.derive = derive
  const waitingForImage = images ? Object.values(images).some((img) => !img) : false
  live.current.speed = reduced ? 0 : speed

  const colorKey = colors ? JSON.stringify(colors) : ""
  const resolveColors = React.useCallback(() => {
    const el = rootRef.current
    const out: Record<string, Vec4> = {}
    for (const [name, css] of Object.entries(colors ?? {})) out[name] = resolveColor(css, el)
    live.current.colors = out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorKey])

  // Set up WebGL once per shader (and again after a lost context comes back).
  React.useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, premultipliedAlpha: true })
    if (!gl) {
      setFailed(true)
      return
    }
    const program = link(gl, fragmentShader)
    if (!program) {
      setFailed(true)
      return
    }
    setFailed(false)
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    // Textures: one unit per sampler, uploaded again only when the picture changes.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    const textures = new Map<string, { texture: WebGLTexture; unit: number; source: TextureSource }>()
    const upload = (name: string, img: TextureSource) => {
      const existing = textures.get(name)
      if (existing?.source === img) return true
      const unit = existing?.unit ?? textures.size
      const texture = existing?.texture ?? gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      } catch (error) {
        // A cross-origin picture without CORS headers lands here
        console.warn("Dens-UI effects: the browser refused to read this image", error)
        return false
      }
      textures.set(name, { texture, unit, source: img })
      return true
    }

    const locations = new Map<string, WebGLUniformLocation | null>()
    const loc = (name: string) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name))
      return locations.get(name) ?? null
    }

    let pixelRatio = 1
    let raf = 0
    let last = 0
    let looping = false
    let onScreen = true
    const state = live.current

    const draw = () => {
      if (gl.isContextLost()) return
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const imageUniforms: Record<string, UniformValue> = {}
      for (const [name, img] of Object.entries(state.images ?? {})) {
        if (!img || !upload(name, img)) return
        imageUniforms[`${name}AspectRatio`] = textureAspect(img)
      }
      for (const [name, t] of textures) {
        const l = loc(name)
        if (!l) continue
        gl.activeTexture(gl.TEXTURE0 + t.unit)
        gl.bindTexture(gl.TEXTURE_2D, t.texture)
        gl.uniform1i(l, t.unit)
      }
      const base: Record<string, UniformValue> = {
        u_resolution: [canvas.width, canvas.height],
        u_pixelRatio: pixelRatio,
        u_time: state.time * 0.001,
        u_imageAspectRatio: 1,
      }
      for (const [name, value] of Object.entries({ ...base, ...state.uniforms, ...state.colors, ...state.derive?.(state.colors), ...imageUniforms })) {
        const l = loc(name)
        if (l) setUniform(gl, l, value)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    const tick = (now: number) => {
      if (last) state.time += (now - last) * state.speed
      last = now
      draw()
      raf = looping ? requestAnimationFrame(tick) : 0
    }

    const syncLoop = () => {
      const shouldLoop = state.speed !== 0 && onScreen && state.visible
      if (shouldLoop && !looping) {
        looping = true
        last = 0
        if (!raf) raf = requestAnimationFrame(tick)
      } else if (!shouldLoop) {
        looping = false
      }
    }
    const requestDraw = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    state.requestDraw = requestDraw
    state.syncLoop = syncLoop

    const resize = () => {
      const { width, height } = root.getBoundingClientRect()
      const dpr = Math.min(devicePixelRatio || 1, maxPixelRatio)
      const ratio = Math.min(dpr, Math.sqrt(MAX_PIXELS / Math.max(1, width * height)))
      pixelRatio = ratio
      const w = Math.max(1, Math.round(width * ratio))
      const h = Math.max(1, Math.round(height * ratio))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      requestDraw()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(root)
    resize()

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      syncLoop()
    })
    io.observe(root)

    const onVisibility = () => {
      state.visible = document.visibilityState !== "hidden"
      syncLoop()
    }
    document.addEventListener("visibilitychange", onVisibility)

    const onLost = (e: Event) => {
      e.preventDefault()
      looping = false
    }
    const onRestored = () => setContextKey((k) => k + 1)
    canvas.addEventListener("webglcontextlost", onLost)
    canvas.addEventListener("webglcontextrestored", onRestored)

    syncLoop()
    requestDraw()

    return () => {
      looping = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onRestored)
      state.requestDraw = () => {}
      state.syncLoop = () => {}
      for (const t of textures.values()) gl.deleteTexture(t.texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [fragmentShader, maxPixelRatio, contextKey])

  // Colours: resolve now, and again whenever the theme can have changed.
  React.useEffect(() => {
    resolveColors()
    live.current.requestDraw()
    const again = () => {
      resolveColors()
      live.current.requestDraw()
    }
    const mo = new MutationObserver(again)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] })
    const mq = matchMedia("(prefers-color-scheme: dark)")
    mq.addEventListener("change", again)
    return () => {
      mo.disconnect()
      mq.removeEventListener("change", again)
    }
  }, [resolveColors])

  // Any prop change: draw once more, and start or stop the loop.
  React.useEffect(() => {
    live.current.syncLoop()
    live.current.requestDraw()
  })

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ ...((failed || waitingForImage) && fallbackColor ? { background: fallbackColor } : null), ...style }}
      {...rest}
    >
      <canvas
        ref={canvasRef}
        className={cn("absolute inset-0 block size-full", (failed || waitingForImage) && "hidden")}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      />
      {children ? <div className="relative">{children}</div> : null}
    </div>
  )
}
