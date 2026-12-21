import { ImageIcon, PlayIcon } from "lucide-react";
import { Photo } from "@/components/photo";
import type { FrameView } from "@/lib/catalog-types";
import { cn } from "@/lib/utils";

/**
 * The work's frames as an editorial sequence, no captions:
 * - a landscape gets its own row and bleeds to one screen edge, alternating sides;
 * - two portraits in a row sit side by side, the second dropped lower;
 * - a lone portrait sits off-centre.
 * Phones get one full-width column.
 */
type Row =
  | { type: "wide"; frame: FrameView; side: "left" | "right" }
  | { type: "pair"; frames: [FrameView, FrameView]; flip: boolean }
  | { type: "single"; frame: FrameView; flip: boolean };

const isWide = (f: FrameView) => f.ratio[0] > f.ratio[1];

function toRows(frames: FrameView[]): Row[] {
  const rows: Row[] = [];
  let wide = 0;
  let tall = 0;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (isWide(f)) {
      rows.push({
        type: "wide",
        frame: f,
        side: wide++ % 2 ? "right" : "left",
      });
    } else if (frames[i + 1] && !isWide(frames[i + 1])) {
      rows.push({
        type: "pair",
        frames: [f, frames[++i]],
        flip: tall++ % 2 === 1,
      });
    } else {
      rows.push({ type: "single", frame: f, flip: tall++ % 2 === 1 });
    }
  }
  return rows;
}

const EMBED = {
  youtube: (id: string) => `https://www.youtube-nocookie.com/embed/${id}`,
  vimeo: (id: string) => `https://player.vimeo.com/video/${id}?dnt=1`,
} as const;

/** `sizes` per layout slot, so the browser fetches the smallest sharp rendition. */
const SIZES = {
  wide: "(min-width: 1024px) 75vw, 100vw",
  pair: "(min-width: 1024px) 34vw, 100vw",
  single: "(min-width: 1024px) 42vw, 100vw",
} as const;

function Frame({
  frame,
  slot,
  priority = false,
  className,
}: {
  frame: FrameView;
  slot: keyof typeof SIZES;
  priority?: boolean;
  className?: string;
}) {
  const [w, h] = frame.ratio;
  const { asset } = frame;
  if (asset?.video) {
    return (
      <div
        className={cn("relative bg-graphite", className)}
        style={{ aspectRatio: "16 / 9" }}
      >
        <iframe
          src={EMBED[asset.video.provider](asset.video.id)}
          title={asset.alt ?? "Video"}
          loading={priority ? "eager" : "lazy"}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      </div>
    );
  }
  if (asset?.sources.length) {
    return (
      <Photo
        asset={asset}
        sizes={SIZES[slot]}
        priority={priority}
        className={cn("block h-auto w-full", className)}
      />
    );
  }
  return (
    <div
      className={cn(
        "relative grid place-items-center bg-graphite/[0.07]",
        className,
      )}
      style={{ aspectRatio: `${w} / ${h}` }}
    >
      {frame.medium === "video" ? (
        <PlayIcon aria-hidden className="size-6 text-muted-foreground" />
      ) : (
        <ImageIcon aria-hidden className="size-6 text-muted-foreground" />
      )}
      <span className="absolute bottom-2 right-2.5 font-mono text-[11px] tabular-nums text-muted-foreground">
        {w}:{h}
      </span>
    </div>
  );
}

export function FrameSequence({
  frames,
  title,
}: {
  frames: FrameView[];
  title: string;
}) {
  return (
    <section
      aria-label={`${title}, ${frames.length} frames`}
      className="flex flex-col gap-2 lg:gap-[7vw]"
    >
      {toRows(frames).map((row, i) => {
        if (row.type === "wide") {
          return (
            <div key={i} className="lg:grid lg:grid-cols-12">
              <Frame
                frame={row.frame}
                slot="wide"
                priority={i === 0}
                className={
                  row.side === "left"
                    ? "lg:col-start-1 lg:col-end-10"
                    : "lg:col-start-4 lg:col-end-13"
                }
              />
            </div>
          );
        }
        if (row.type === "pair") {
          const [a, b] = row.frames;
          return (
            <div
              key={i}
              className="flex flex-col gap-2 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6"
            >
              <Frame
                frame={a}
                slot="pair"
                priority={i === 0}
                className={
                  row.flip
                    ? "lg:col-start-3 lg:col-end-7"
                    : "lg:col-start-2 lg:col-end-6"
                }
              />
              <Frame
                frame={b}
                slot="pair"
                priority={i === 0}
                className={cn(
                  "lg:mt-[16vw]",
                  row.flip
                    ? "lg:col-start-9 lg:col-end-13"
                    : "lg:col-start-8 lg:col-end-12",
                )}
              />
            </div>
          );
        }
        return (
          <div key={i} className="lg:grid lg:grid-cols-12">
            <Frame
              frame={row.frame}
              slot="single"
              priority={i === 0}
              className={
                row.flip
                  ? "lg:col-start-7 lg:col-end-12"
                  : "lg:col-start-3 lg:col-end-8"
              }
            />
          </div>
        );
      })}
    </section>
  );
}
