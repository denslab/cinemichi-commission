import { IMMUTABLE } from "@/lib/media/config";
import { verifyRendition } from "@/lib/media/url";
import { downloadBuffer, TelegramError } from "@/lib/telegram";

/**
 * Rendition proxy: Telegram → Vercel CDN → browser.
 *
 * The function runs only on a CDN miss. Responses are immutable for a year
 * in the browser and on Vercel's CDN, so repeat views cost no function time
 * and no Telegram call. A broken id (404) is cached for a minute so it can't
 * hammer the function. A failed download (502) may work a moment later, so
 * browsers never keep it and the CDN holds it for only a few seconds.
 */

const shortError = (status: 404 | 502) =>
  new Response(null, {
    status,
    headers:
      status === 404
        ? { "Cache-Control": "public, max-age=60", "Vercel-CDN-Cache-Control": "max-age=60" }
        : { "Cache-Control": "no-store", "Vercel-CDN-Cache-Control": "max-age=5" },
  });

/** Name and code only: a full error could carry the URL, and with it the bot token. */
function errorLabel(err: unknown): string {
  if (err instanceof TelegramError) return `Telegram ${err.code}`;
  if (!(err instanceof Error)) return "unknown";
  const code = (err.cause as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? `${err.name} ${code}` : err.name;
}

export async function GET(_req: Request, ctx: RouteContext<"/m/[sig]/[fileId]">) {
  const { sig, fileId: rawId } = await ctx.params;
  const fileId = decodeURIComponent(rawId);
  if (!verifyRendition(sig, fileId)) return shortError(404);

  try {
    const photo = await downloadBuffer(fileId);
    return new Response(new Uint8Array(photo), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(photo.length),
        "Cache-Control": IMMUTABLE,
        "Vercel-CDN-Cache-Control": "max-age=31536000",
        ETag: `"${sig}"`,
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-site",
      },
    });
  } catch (err) {
    const code = err instanceof TelegramError ? err.code : 502;
    console.error("photo download failed:", errorLabel(err));
    return shortError(code === 400 || code === 404 ? 404 : 502);
  }
}
