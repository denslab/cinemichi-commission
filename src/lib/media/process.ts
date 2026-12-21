import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { MAX_RENDITION_BYTES, PLACEHOLDER_EDGE, RENDITIONS } from "./config";

export type Rendition = { w: number; h: number; data: Buffer };
export type Processed = {
  hash: string;
  width: number;
  height: number;
  placeholder: string;
  renditions: Rendition[];
};

const ARTIST = "Cinemichi Production";

// Large originals (50 MP+) are fine; refuse only absurd inputs.
const INPUT = { limitInputPixels: 268_402_689, failOn: "error" as const };

export function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

export async function processImage(original: Buffer): Promise<Processed> {
  // autoOrient applies EXIF rotation once, so width/height below are what people see.
  const base = sharp(original, INPUT).autoOrient();
  const meta = await base.clone().metadata();
  const srcW = meta.autoOrient?.width ?? meta.width;
  const srcH = meta.autoOrient?.height ?? meta.height;
  if (!srcW || !srcH) throw new Error("Gambar tidak terbaca (tanpa dimensi)");
  const longEdge = Math.max(srcW, srcH);

  // Drop sizes the original can't fill, but always keep at least one.
  const targets = RENDITIONS.filter((r, i) => r.edge <= longEdge || i === 0);
  const renditions: Rendition[] = [];

  for (const target of targets) {
    const edge = Math.min(target.edge, longEdge);
    let quality: number = target.quality;
    for (;;) {
      const { data, info } = await base
        .clone()
        .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true, kernel: "lanczos3" })
        // Light sharpening restores the crispness lost when downscaling a lot.
        .sharpen(edge <= 960 ? { sigma: 0.6 } : { sigma: 0.4 })
        // Convert wide-gamut (Display P3, Adobe RGB) to sRGB and tag it, so every browser shows the same colour.
        .withIccProfile("srgb")
        // Metadata is stripped (GPS, camera serial); only credit is written back.
        .withExif({ IFD0: { Artist: ARTIST, Copyright: `© ${ARTIST}` } })
        .webp({ quality, effort: 5, smartSubsample: true, preset: "photo" })
        .toBuffer({ resolveWithObject: true });
      if (data.length <= MAX_RENDITION_BYTES || quality <= 64) {
        renditions.push({ w: info.width, h: info.height, data });
        break;
      }
      quality -= 6;
    }
  }

  const tiny = await base
    .clone()
    .resize({ width: PLACEHOLDER_EDGE, height: PLACEHOLDER_EDGE, fit: "inside" })
    .toColourspace("srgb")
    .webp({ quality: 40 })
    .toBuffer();

  return {
    hash: sha256(original),
    width: srcW,
    height: srcH,
    placeholder: `data:image/webp;base64,${tiny.toString("base64")}`,
    renditions,
  };
}
