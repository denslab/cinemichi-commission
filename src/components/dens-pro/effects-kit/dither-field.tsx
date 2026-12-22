/**
 * DitherField: an animated two-colour field (noise, warp, dots, wave, ripple, swirl or a lit sphere) drawn with
 * ordered or random dithering, like an early computer screen.
 *
 * The fragment shader is ported from paper-design/shaders (Apache-2.0), packages/shaders/src/shaders/dithering.ts.
 * Changes by Denslab: the Bayer tables moved to glsl.ts so the image effects can share them; React component with
 * Dens-UI presets and theme-token colours; the parameter object is mapped to uniforms by `ditherFieldUniforms`.
 * See LICENSE-APACHE.txt and NOTICE.txt in this folder.
 */
import { bayer, declarePI, hash11, hash21, simplexNoise } from "./glsl"
import { ShaderCanvas, sizingUniforms, withoutUndefined, type EffectSizing, type ShaderCanvasProps } from "./shader-canvas"

export const ditherFieldShader = `#version 300 es
precision mediump float;

uniform float u_time;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

uniform float u_pxSize;
uniform vec4 u_colorBack;
uniform vec4 u_colorFront;
uniform float u_shape;
uniform float u_type;

out vec4 fragColor;

${simplexNoise}
${declarePI}
${hash11}
${hash21}
${bayer}

float getSimplexNoise(vec2 uv, float t) {
  float noise = .5 * snoise(uv - vec2(0., .3 * t));
  noise += .5 * snoise(2. * uv + vec2(0., .32 * t));
  return noise;
}

void main() {
  float t = .5 * u_time;

  float pxSize = u_pxSize * u_pixelRatio;
  vec2 pxSizeUV = gl_FragCoord.xy - .5 * u_resolution;
  pxSizeUV /= pxSize;
  vec2 canvasPixelizedUV = (floor(pxSizeUV) + .5) * pxSize;
  vec2 normalizedUV = canvasPixelizedUV / u_resolution;

  vec2 ditheringNoiseUV = canvasPixelizedUV;
  vec2 shapeUV = normalizedUV;

  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * PI / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 boxSize = vec2(
    (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
    (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  if (u_shape > 3.5) {
    vec2 objectBoxSize = vec2(0.);
    objectBoxSize.x = min(boxSize.x, boxSize.y);
    if (u_fit == 1.) {
      objectBoxSize.x = min(u_resolution.x, u_resolution.y);
    } else if (u_fit == 2.) {
      objectBoxSize.x = max(u_resolution.x, u_resolution.y);
    }
    objectBoxSize.y = objectBoxSize.x;
    vec2 objectWorldScale = u_resolution.xy / objectBoxSize;

    shapeUV *= objectWorldScale;
    shapeUV += boxOrigin * (objectWorldScale - 1.);
    shapeUV += vec2(-u_offsetX, u_offsetY);
    shapeUV /= u_scale;
    shapeUV = graphicRotation * shapeUV;
  } else {
    vec2 patternBoxSize = vec2(0.);
    patternBoxSize.x = patternBoxRatio * min(boxSize.x / patternBoxRatio, boxSize.y);
    float patternWorldNoFitBoxWidth = patternBoxSize.x;
    if (u_fit == 1.) {
      patternBoxSize.x = patternBoxRatio * min(u_resolution.x / patternBoxRatio, u_resolution.y);
    } else if (u_fit == 2.) {
      patternBoxSize.x = patternBoxRatio * max(u_resolution.x / patternBoxRatio, u_resolution.y);
    }
    patternBoxSize.y = patternBoxSize.x / patternBoxRatio;
    vec2 patternWorldScale = u_resolution.xy / patternBoxSize;

    shapeUV += vec2(-u_offsetX, u_offsetY) / patternWorldScale;
    shapeUV += boxOrigin;
    shapeUV -= boxOrigin / patternWorldScale;
    shapeUV *= u_resolution.xy;
    shapeUV /= u_pixelRatio;
    if (u_fit > 0.) {
      shapeUV *= (patternWorldNoFitBoxWidth / patternBoxSize.x);
    }
    shapeUV /= u_scale;
    shapeUV = graphicRotation * shapeUV;
    shapeUV += boxOrigin / patternWorldScale;
    shapeUV -= boxOrigin;
    shapeUV += .5;
  }

  float shape = 0.;
  if (u_shape < 1.5) {
    shapeUV *= .001;
    shape = 0.5 + 0.5 * getSimplexNoise(shapeUV, t);
    shape = smoothstep(0.3, 0.9, shape);
  } else if (u_shape < 2.5) {
    shapeUV *= .003;
    for (float i = 1.0; i < 6.0; i++) {
      shapeUV.x += 0.6 / i * cos(i * 2.5 * shapeUV.y + t);
      shapeUV.y += 0.6 / i * cos(i * 1.5 * shapeUV.x + t);
    }
    shape = .15 / max(0.001, abs(sin(t - shapeUV.y - shapeUV.x)));
    shape = smoothstep(0.02, 1., shape);
  } else if (u_shape < 3.5) {
    shapeUV *= .05;
    float stripeIdx = floor(2. * shapeUV.x / TWO_PI);
    float rand = hash11(stripeIdx * 10.);
    rand = sign(rand - .5) * pow(.1 + abs(rand), .4);
    shape = sin(shapeUV.x) * cos(shapeUV.y - 5. * rand * t);
    shape = pow(abs(shape), 6.);
  } else if (u_shape < 4.5) {
    shapeUV *= 4.;
    float wave = cos(.5 * shapeUV.x - 2. * t) * sin(1.5 * shapeUV.x + t) * (.75 + .25 * cos(3. * t));
    shape = 1. - smoothstep(-1., 1., shapeUV.y + wave);
  } else if (u_shape < 5.5) {
    float dist = length(shapeUV);
    float waves = sin(pow(dist, 1.7) * 7. - 3. * t) * .5 + .5;
    shape = waves;
  } else if (u_shape < 6.5) {
    float l = length(shapeUV);
    float angle = 6. * atan(shapeUV.y, shapeUV.x) + 4. * t;
    float twist = 1.2;
    float offset = 1. / pow(max(l, 1e-6), twist) + angle / TWO_PI;
    float mid = smoothstep(0., 1., pow(l, twist));
    shape = mix(0., fract(offset), mid);
  } else {
    shapeUV *= 2.;
    float d = 1. - pow(length(shapeUV), 2.);
    vec3 pos = vec3(shapeUV, sqrt(max(0., d)));
    vec3 lightPos = normalize(vec3(cos(1.5 * t), .8, sin(1.25 * t)));
    shape = .5 + .5 * dot(lightPos, pos);
    shape *= step(0., d);
  }

  int type = int(floor(u_type));
  float dithering = 0.0;
  switch (type) {
    case 1: {
      dithering = step(hash21(ditheringNoiseUV), shape);
    } break;
    case 2:
      dithering = getBayerValue(pxSizeUV, 2);
      break;
    case 3:
      dithering = getBayerValue(pxSizeUV, 4);
      break;
    default:
      dithering = getBayerValue(pxSizeUV, 8);
      break;
  }

  dithering -= .5;
  float res = step(.5, shape + dithering);

  vec3 fgColor = u_colorFront.rgb * u_colorFront.a;
  float fgOpacity = u_colorFront.a;
  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  float bgOpacity = u_colorBack.a;

  vec3 color = fgColor * res;
  float opacity = fgOpacity * res;

  color += bgColor * (1. - opacity);
  opacity += bgOpacity * (1. - opacity);

  fragColor = vec4(color, opacity);
}
`

export const DITHER_SHAPES = { simplex: 1, warp: 2, dots: 3, wave: 4, ripple: 5, swirl: 6, sphere: 7 } as const
export type DitherShape = keyof typeof DITHER_SHAPES

/** `random` is noise; the Bayer matrices give the cross-hatched look of old screens, coarser at 2x2 */
export const DITHER_TYPES = { random: 1, "2x2": 2, "4x4": 3, "8x8": 4 } as const
export type DitherType = keyof typeof DITHER_TYPES

export interface DitherFieldOptions extends EffectSizing {
  colorBack?: string
  colorFront?: string
  shape?: DitherShape
  type?: DitherType
  /** Size of one dither pixel in CSS pixels */
  size?: number
  /** Animation speed, 0 = still; reduced motion always shows a still frame */
  speed?: number
}

export const DITHER_FIELD_PRESETS = {
  /** Mars Green warp on the page ground */
  mars: { colorBack: "var(--background)", colorFront: "var(--brand)", shape: "warp", type: "4x4", size: 2, speed: 1 },
  /** Ink noise, quiet enough to sit behind text */
  ink: {
    colorBack: "var(--background)",
    colorFront: "color-mix(in oklab, var(--foreground) 35%, transparent)",
    shape: "simplex",
    type: "8x8",
    size: 2,
    speed: 0.6,
  },
  /** A lit sphere in Hermès Orange on ink, for one attention moment */
  signal: { colorBack: "var(--foreground)", colorFront: "var(--highlight)", shape: "sphere", type: "4x4", size: 3, speed: 1 },
} satisfies Record<string, DitherFieldOptions>

export type DitherFieldPreset = keyof typeof DITHER_FIELD_PRESETS

export function ditherFieldUniforms(options: DitherFieldOptions) {
  const o = { ...DITHER_FIELD_PRESETS.mars, ...options }
  return {
    uniforms: {
      u_shape: DITHER_SHAPES[o.shape],
      u_type: DITHER_TYPES[o.type],
      u_pxSize: Math.max(0.5, o.size),
      ...sizingUniforms(o, o.shape === "wave" || o.shape === "ripple" || o.shape === "swirl" || o.shape === "sphere" ? "contain" : "none"),
    },
    colors: { u_colorBack: o.colorBack, u_colorFront: o.colorFront },
    speed: o.speed,
  }
}

export interface DitherFieldProps
  extends DitherFieldOptions,
    Omit<ShaderCanvasProps, "fragmentShader" | "uniforms" | "colors" | "speed"> {
  /** Starting values; any option you pass wins over the preset */
  preset?: DitherFieldPreset
}

export function DitherField({
  preset = "mars",
  colorBack,
  colorFront,
  shape,
  type,
  size,
  speed,
  fit,
  scale,
  rotation,
  offsetX,
  offsetY,
  originX,
  originY,
  worldWidth,
  worldHeight,
  ...rest
}: DitherFieldProps) {
  const given = { colorBack, colorFront, shape, type, size, speed, fit, scale, rotation, offsetX, offsetY, originX, originY, worldWidth, worldHeight }
  const options: DitherFieldOptions = { ...DITHER_FIELD_PRESETS[preset], ...withoutUndefined(given) }
  const u = ditherFieldUniforms(options)
  return (
    <ShaderCanvas
      fragmentShader={ditherFieldShader}
      uniforms={u.uniforms}
      colors={u.colors}
      speed={u.speed}
      fallbackColor={u.colors.u_colorBack}
      {...rest}
    />
  )
}
