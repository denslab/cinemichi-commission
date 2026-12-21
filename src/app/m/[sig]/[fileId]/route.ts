import { IMMUTABLE } from "@/lib/media/config";
import { verifyRendition } from "@/lib/media/url";
import { downloadFile, TelegramError } from "@/lib/telegram";

/**
 * Rendition proxy: Telegram → Vercel CDN → browser.
 *
 * The function runs only on a CDN miss. Responses are immutable for a year
 * in the browser and on Vercel's CDN, so repeat views cost no function time
 * and no Telegram call. Errors are cached for a minute so a broken id can't
 * hammer the function.
 */

const shortError = (status: number) =>
  new Response(null, {
    status,
    headers: { "Cache-Control": "public, max-age=60", "Vercel-CDN-Cache-Control": "max-age=60" },
  });

export async function GET(_req: Request, ctx: RouteContext<"/m/[sig]/[fileId]">) {
  const { sig, fileId: rawId } = await ctx.params;
  const fileId = decodeURIComponent(rawId);
  if (!verifyRendition(sig, fileId)) return shortError(404);

  try {
    const upstream = await downloadFile(fileId);
    const headers = new Headers({
      "Content-Type": "image/webp",
      "Cache-Control": IMMUTABLE,
      "Vercel-CDN-Cache-Control": "max-age=31536000",
      ETag: `"${sig}"`,
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-site",
    });
    const length = upstream.headers.get("content-length");
    if (length) headers.set("Content-Length", length);
    return new Response(upstream.body, { status: 200, headers });
  } catch (err) {
    const code = err instanceof TelegramError ? err.code : 502;
    return shortError(code === 400 || code === 404 ? 404 : 502);
  }
}
