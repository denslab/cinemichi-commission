import "server-only";
import { env } from "../env";
import { supabaseAdmin } from "../supabase";
import { sendDocument } from "../telegram";
import { processImage, sha256 } from "./process";

export type SourceRef = {
  chat_id: number;
  message_id: number;
  file_id: string;
  file_unique_id: string;
  file_name?: string;
  mime_type?: string;
  bytes: number;
};

export type IngestInput = {
  original: Buffer;
  /** Where the original lives in the Telegram Drive channel. Null = upload it there first. */
  source: SourceRef | null;
  fileName: string;
  workSlug?: string;
  caption?: string;
};

export type IngestResult =
  | { status: "ready"; assetId: string; renditions: number; bytes: number }
  | { status: "duplicate"; assetId: string }
  | { status: "failed"; assetId?: string; error: string };

/** `#slug` in a Telegram caption assigns the photo to that work. */
export function slugFromCaption(caption?: string): string | undefined {
  return caption?.match(/#([a-z0-9]+(?:[-_][a-z0-9]+)*)/i)?.[1].toLowerCase().replaceAll("_", "-");
}

async function workIdFor(slug?: string): Promise<string | null> {
  if (!slug) return null;
  const { data } = await supabaseAdmin().from("works").select("id").eq("slug", slug).maybeSingle();
  return data?.id ?? null;
}

/**
 * Original → web renditions (sharp) → Telegram storage channel → Supabase row.
 * Idempotent on the original's SHA-256, so Telegram webhook retries and
 * re-running the CLI on the same folder never duplicate a photo.
 */
export async function ingestImage(input: IngestInput): Promise<IngestResult> {
  const db = supabaseAdmin();
  const tg = env.telegram();
  const hash = sha256(input.original);

  const { data: existing } = await db.from("assets").select("id, status").eq("content_hash", hash).maybeSingle();
  if (existing && existing.status !== "failed") return { status: "duplicate", assetId: existing.id };

  const workId = await workIdFor(input.workSlug);
  const row = existing
    ? existing
    : (
        await db
          .from("assets")
          .insert({ content_hash: hash, work_id: workId, caption: input.caption ?? null, status: "processing" })
          .select("id")
          .single()
      ).data;
  if (!row) return { status: "failed", error: "Gagal membuat baris aset" };

  try {
    const processed = await processImage(input.original);

    let source = input.source;
    if (!source) {
      const stored = await sendDocument(
        tg.TELEGRAM_SOURCE_CHAT_ID,
        { data: input.original, name: input.fileName, type: "application/octet-stream" },
        input.workSlug ? `#${input.workSlug}` : undefined,
      );
      source = { ...stored, file_name: input.fileName, bytes: stored.bytes };
    }

    const stem = row.id.slice(0, 8);
    const variants = [];
    for (const r of processed.renditions) {
      const stored = await sendDocument(tg.TELEGRAM_STORAGE_CHAT_ID, {
        data: r.data,
        name: `${stem}-${r.w}x${r.h}.webp`,
        type: "image/webp",
      });
      variants.push({ w: r.w, h: r.h, bytes: r.data.length, file_id: stored.file_id, file_unique_id: stored.file_unique_id, message_id: stored.message_id });
    }

    const { error } = await db
      .from("assets")
      .update({
        status: "ready",
        work_id: workId,
        width: processed.width,
        height: processed.height,
        placeholder: processed.placeholder,
        source,
        variants,
        error: null,
      })
      .eq("id", row.id);
    if (error) throw new Error(error.message);

    return { status: "ready", assetId: row.id, renditions: variants.length, bytes: variants.reduce((s, v) => s + v.bytes, 0) };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.from("assets").update({ status: "failed", error: message }).eq("id", row.id);
    return { status: "failed", assetId: row.id, error: message };
  }
}
