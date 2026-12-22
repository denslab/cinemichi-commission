import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { TAGS } from "@/lib/data";
import { env } from "@/lib/env";
import { ingestImage, slugFromCaption, type SourceRef } from "@/lib/media/ingest";
import { BOT_DOWNLOAD_LIMIT, downloadBuffer, ORIGINAL_TIMEOUT, type TgMessage } from "@/lib/telegram";

/**
 * Telegram calls this when a file is posted in the Telegram Drive channel
 * (the bot must be an admin there). We answer 200 at once and process the
 * photo afterwards, so Telegram never retries because of a slow upload.
 */

function sameSecret(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function pickImage(msg: TgMessage): Omit<SourceRef, "chat_id" | "message_id"> | null {
  const doc = msg.document;
  if (doc?.mime_type?.startsWith("image/")) {
    return { file_id: doc.file_id, file_unique_id: doc.file_unique_id, file_name: doc.file_name, mime_type: doc.mime_type, bytes: doc.file_size ?? 0 };
  }
  // "Media mode" uploads arrive as Telegram photos (recompressed, max 2560 px). File mode keeps the original.
  const photo = msg.photo?.at(-1);
  if (photo) return { file_id: photo.file_id, file_unique_id: photo.file_unique_id, mime_type: "image/jpeg", bytes: photo.file_size ?? 0 };
  return null;
}

export async function POST(req: Request) {
  const tg = env.telegram();
  if (!sameSecret(req.headers.get("x-telegram-bot-api-secret-token"), tg.TELEGRAM_WEBHOOK_SECRET)) {
    return new Response("forbidden", { status: 403 });
  }

  const update = (await req.json().catch(() => null)) as { channel_post?: TgMessage } | null;
  const msg = update?.channel_post;
  if (!msg || String(msg.chat.id) !== tg.TELEGRAM_SOURCE_CHAT_ID) return Response.json({ ok: true, skipped: "chat" });

  const file = pickImage(msg);
  if (!file) return Response.json({ ok: true, skipped: "not an image" });
  if (file.bytes > BOT_DOWNLOAD_LIMIT) {
    console.warn(`[webhook] pesan ${msg.message_id}: ${file.bytes} B > 20 MB, impor lewat \`npm run ingest\``);
    return Response.json({ ok: true, skipped: "too large for Bot API" });
  }

  after(async () => {
    const workSlug = slugFromCaption(msg.caption);
    const result = await ingestImage({
      original: await downloadBuffer(file.file_id, ORIGINAL_TIMEOUT),
      source: { ...file, chat_id: msg.chat.id, message_id: msg.message_id },
      fileName: file.file_name ?? `tg-${msg.message_id}.jpg`,
      workSlug,
      caption: msg.caption?.replace(/#[\w-]+/g, "").trim() || undefined,
    });
    console.info(`[webhook] pesan ${msg.message_id}:`, result);
    if (result.status === "ready") {
      revalidateTag(TAGS.works, "max");
      if (workSlug) revalidateTag(TAGS.work(workSlug), "max");
    }
  });

  return Response.json({ ok: true });
}
