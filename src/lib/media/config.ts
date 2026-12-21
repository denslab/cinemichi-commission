/**
 * Web renditions made once at ingest time, never on request.
 *
 * Sizes are on the LONG edge so portrait shots don't balloon: a 2560 px wide
 * portrait would be 3840 px tall. Actual widths go into `srcset`, so the
 * browser still picks correctly for any orientation.
 *
 * Quality 82 WebP keeps skin tones and gradients clean (no banding at the
 * 1600/2560 sizes people view full-screen); thumbnails can go lower because
 * they are small on screen. Tuned for photography, not UI screenshots.
 */
export const RENDITIONS = [
  { edge: 480, quality: 76 }, // grid thumbnails, mobile cards
  { edge: 960, quality: 80 }, // cards, mobile full-width
  { edge: 1600, quality: 82 }, // desktop full-width, mobile lightbox
  { edge: 2560, quality: 82 }, // HD lightbox, retina desktop
] as const;

/** Vercel Functions cap a response body at 4.5 MB; stay well under it. */
export const MAX_RENDITION_BYTES = 4 * 1024 * 1024;

export const PLACEHOLDER_EDGE = 24;

/** Immutable: a rendition URL embeds its Telegram file id, so new bytes = new URL. */
export const IMMUTABLE = "public, max-age=31536000, immutable";
