import { ImageIcon, PlayIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlaceholderFrame } from "@/lib/placeholder-works";

/**
 * The work's frames as an editorial sequence, no captions:
 * - a landscape gets its own row and bleeds to one screen edge, alternating sides;
 * - two portraits in a row sit side by side, the second dropped lower;
 * - a lone portrait sits off-centre.
 * Phones get one full-width column.
 */
type Row =
  | { type: "wide"; frame: PlaceholderFrame; side: "left" | "right" }
  | { type: "pair"; frames: [PlaceholderFrame, PlaceholderFrame]; flip: boolean }
  | { type: "single"; frame: PlaceholderFrame; flip: boolean };

const isWide = (f: PlaceholderFrame) => f.ratio[0] > f.ratio[1];

function toRows(frames: PlaceholderFrame[]): Row[] {
  const rows: Row[] = [];
  let wide = 0;
  let tall = 0;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (isWide(f)) {
      rows.push({ type: "wide", frame: f, side: wide++ % 2 ? "right" : "left" });
    } else if (frames[i + 1] && !isWide(frames[i + 1])) {
      rows.push({ type: "pair", frames: [f, frames[++i]], flip: tall++ % 2 === 1 });
    } else {
      rows.push({ type: "single", frame: f, flip: tall++ % 2 === 1 });
    }
  }
  return rows;
}

/** Placeholder until real renditions exist; swap for <Photo> (src/components/photo.tsx). */
function Frame({ frame, className }: { frame: PlaceholderFrame; className?: string }) {
  const [w, h] = frame.ratio;
  return (
    <div
      className={cn("relative grid place-items-center bg-graphite/[0.07]", className)}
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

export function FrameSequence({ frames, title }: { frames: PlaceholderFrame[]; title: string }) {
  return (
    <section aria-label={`${title}, ${frames.length} frames`} className="flex flex-col gap-2 lg:gap-[7vw]">
      {toRows(frames).map((row, i) => {
        if (row.type === "wide") {
          return (
            <div key={i} className="lg:grid lg:grid-cols-12">
              <Frame
                frame={row.frame}
                className={row.side === "left" ? "lg:col-start-1 lg:col-end-10" : "lg:col-start-4 lg:col-end-13"}
              />
            </div>
          );
        }
        if (row.type === "pair") {
          const [a, b] = row.frames;
          return (
            <div key={i} className="flex flex-col gap-2 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-6">
              <Frame frame={a} className={row.flip ? "lg:col-start-3 lg:col-end-7" : "lg:col-start-2 lg:col-end-6"} />
              <Frame
                frame={b}
                className={cn("lg:mt-[16vw]", row.flip ? "lg:col-start-9 lg:col-end-13" : "lg:col-start-8 lg:col-end-12")}
              />
            </div>
          );
        }
        return (
          <div key={i} className="lg:grid lg:grid-cols-12">
            <Frame frame={row.frame} className={row.flip ? "lg:col-start-7 lg:col-end-12" : "lg:col-start-3 lg:col-end-8"} />
          </div>
        );
      })}
    </section>
  );
}
