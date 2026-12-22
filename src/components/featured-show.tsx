"use client";

import * as React from "react";
import { ImageIcon } from "lucide-react";
import { Photo } from "@/components/photo";
import type { FeaturedView } from "@/lib/catalog-types";
import { cn } from "@/lib/utils";

/** Time per slide while it plays on its own. */
const DWELL_MS = 6000;

/** Soft graphite halo under floating text, so it stays legible on bright photos. */
const ON_PHOTO =
  "text-lychee [text-shadow:0_1px_2px_rgb(40_50_59/0.6),0_0_14px_rgb(40_50_59/0.45)]";

/** Credits floating on the photo, bottom left. No links here. */
function Credits({
  photographer,
  client,
  onPhoto = true,
}: {
  photographer: string | null;
  client: string | null;
  onPhoto?: boolean;
}) {
  return (
    <dl
      className={cn(
        "pointer-events-none absolute inset-x-5 bottom-5 flex flex-wrap gap-x-8 gap-y-2",
        onPhoto ? ON_PHOTO : "text-graphite",
      )}
    >
      <div className="min-w-0">
        <dt className={cn("text-[11px]", onPhoto ? "text-lychee/90" : "text-graphite/70")}>Photographer</dt>
        <dd className="mt-0.5 truncate text-base font-medium">{photographer ?? "–"}</dd>
      </div>
      <div className="min-w-0">
        <dt className={cn("text-[11px]", onPhoto ? "text-lychee/90" : "text-graphite/70")}>
          {client?.includes(", ") ? "Clients" : "Client"}
        </dt>
        {/* Wraps instead of truncating, so every client stays readable. */}
        <dd className="mt-0.5 text-base font-medium wrap-anywhere">{client ?? "–"}</dd>
      </div>
    </dl>
  );
}

function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * Portrait 4:5 slideshow of featured photos: credits floating bottom left and
 * a column of dots on the right edge. Slides cross-fade every six seconds;
 * hover, focus on a dot or a hidden tab pause it, and with reduced motion it
 * only moves when a dot is pressed.
 */
export function FeaturedShow({ slides }: { slides: FeaturedView[] }) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const reduced = usePrefersReducedMotion();
  const count = slides.length;
  const playing = count > 1 && !paused && !reduced;

  const go = React.useCallback(
    (step: number) => setIndex((i) => (i + step + count) % count),
    [count],
  );

  React.useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => go(1), DWELL_MS);
    return () => clearTimeout(t);
  }, [playing, index, go]);

  React.useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (count === 0) {
    return (
      <figure aria-label="Featured work" data-radius="" className="relative aspect-[4/5] w-full overflow-hidden rounded-[12px] bg-graphite/[0.06]">
        <div className="absolute inset-0 grid place-items-center content-center gap-3 pb-16 text-center">
          <ImageIcon aria-hidden className="mx-auto size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Featured work will show here.</p>
        </div>
        <figcaption>
          <Credits photographer={null} client={null} onPhoto={false} />
        </figcaption>
      </figure>
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured work"
      data-radius=""
      className="keep-light relative aspect-[4/5] w-full overflow-hidden rounded-[12px] bg-graphite/[0.06]"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      {slides.map((s, i) => (
        <div
          key={s.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${count}`}
          aria-hidden={i !== index}
          className={cn(
            "absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none",
            i === index ? "opacity-100" : "opacity-0",
          )}
        >
          <Photo
            asset={s.asset}
            sizes="(min-width: 1280px) 480px, (min-width: 1024px) 400px, 100vw"
            priority={i === 0}
            className="size-full object-cover"
          />
          {/* A soft fade from the bottom edge, not a bar: keeps the floating credits
              readable on snow and sky. Inside the slide, so both cross-fade with their photo. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-graphite/55 via-graphite/20 to-transparent"
          />
          <Credits photographer={s.photographer} client={s.client} />
        </div>
      ))}

      {/* Dots on the right edge, floating on the photo: one per slide, the current one longer. */}
      {count > 1 && (
        <div className="absolute inset-y-0 right-3 flex flex-col items-center justify-center">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1} of ${count}`}
              aria-current={i === index || undefined}
              className="group/dot grid w-7 place-items-center py-1.5 focus-visible:outline-none"
            >
              <span
                data-radius=""
                className={cn(
                  "block w-2 rounded-full bg-lychee shadow-[0_0_0_1px_rgb(40_50_59/0.35),0_1px_6px_rgb(40_50_59/0.5)] transition-[height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/dot:opacity-100 group-focus-visible/dot:outline-2 group-focus-visible/dot:outline-offset-2 group-focus-visible/dot:outline-tiffany motion-reduce:transition-none",
                  i === index ? "h-7 opacity-100" : "h-2 opacity-70",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
