import type { PublicAsset } from "@/lib/data";

/**
 * Responsive photo from pre-made renditions. Plain <img srcset>, not
 * next/image: the sizes already exist, so Vercel Image Optimization (billed
 * per source image) is never involved. `images.unoptimized` stays on as a
 * guard in next.config.ts.
 *
 * `sizes` must describe the rendered width, e.g. "(min-width: 1024px) 33vw, 100vw";
 * the browser then fetches the smallest rendition that is still sharp.
 */
export function Photo({
  asset,
  sizes,
  priority = false,
  className,
}: {
  asset: PublicAsset;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const largest = asset.sources.at(-1);
  if (!largest) return null;
  const fallback = asset.sources.find((s) => s.w >= 960) ?? largest;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- renditions are pre-made; see comment above
    <img
      src={fallback.src}
      srcSet={asset.sources.map((s) => `${s.src} ${s.w}w`).join(", ")}
      sizes={sizes}
      width={asset.width || largest.w}
      height={asset.height || largest.h}
      alt={asset.alt ?? ""}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={className}
      style={
        asset.placeholder
          ? { backgroundImage: `url(${asset.placeholder})`, backgroundSize: "cover", backgroundPosition: "center" }
          : undefined
      }
    />
  );
}
