import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env";

/**
 * Rendition URL: /m/<sig>/<file_id>
 *
 * The file id is in the path so a CDN miss needs no database lookup. The
 * signature stops the route from being used as an open proxy for any file the
 * bot can see (originals included): only ids we signed are served.
 */

function sign(fileId: string): string {
  const { MEDIA_SIGNING_SECRET } = env.media();
  return createHmac("sha256", MEDIA_SIGNING_SECRET).update(fileId).digest("base64url").slice(0, 22);
}

export function renditionUrl(fileId: string): string {
  const { MEDIA_BASE_URL } = env.media();
  return `${MEDIA_BASE_URL}/m/${sign(fileId)}/${encodeURIComponent(fileId)}`;
}

export function verifyRendition(sig: string, fileId: string): boolean {
  const expected = Buffer.from(sign(fileId));
  const given = Buffer.from(sig);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
