import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,

  cacheLife: {
    // Public catalogue: refreshed on demand (ingest, Supabase trigger).
    // The weekly revalidate is only a safety net if an on-demand call is missed.
    catalog: {
      stale: 60 * 5,
      revalidate: 60 * 60 * 24 * 7,
      expire: 60 * 60 * 24 * 30,
    },
  },

  // Photos come pre-sized from the ingest pipeline (src/lib/media). Keeping the
  // optimizer off means an accidental <Image> never adds Vercel image-optimization usage.
  images: { unoptimized: true },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
