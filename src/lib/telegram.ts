import "server-only";
import { env } from "./env";

/**
 * Minimal Telegram Bot API client (no dependency).
 *
 * Limits that shape the design:
 * - getFile downloads files up to 20 MB, upload via sendDocument up to 50 MB.
 * - A file link from getFile stays valid for at least one hour.
 * - Bots may post about 20 messages per minute to one channel; 429 carries retry_after.
 */

const API = "https://api.telegram.org";
export const BOT_DOWNLOAD_LIMIT = 20 * 1024 * 1024;

type TgResult<T> = { ok: true; result: T } | { ok: false; error_code: number; description: string; parameters?: { retry_after?: number } };

export type TgDocument = { file_id: string; file_unique_id: string; file_name?: string; mime_type?: string; file_size?: number };
export type TgPhotoSize = { file_id: string; file_unique_id: string; width: number; height: number; file_size?: number };
export type TgMessage = {
  message_id: number;
  chat: { id: number; type: string; title?: string };
  date: number;
  caption?: string;
  document?: TgDocument;
  photo?: TgPhotoSize[];
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class TelegramError extends Error {
  constructor(message: string, readonly code: number) {
    super(message);
  }
}

async function call<T>(method: string, body: FormData | Record<string, unknown>, attempt = 0): Promise<T> {
  const { TELEGRAM_BOT_TOKEN } = env.telegram();
  const isForm = body instanceof FormData;
  const res = await fetch(`${API}/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: isForm ? undefined : { "content-type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => null)) as TgResult<T> | null;
  if (data?.ok) return data.result;

  const code = data && !data.ok ? data.error_code : res.status;
  const retryAfter = data && !data.ok ? data.parameters?.retry_after : undefined;
  if (attempt < 4 && (code === 429 || code >= 500)) {
    await sleep(retryAfter ? retryAfter * 1000 + 250 : 1000 * 2 ** attempt);
    return call<T>(method, body, attempt + 1);
  }
  // Never include the URL: it carries the bot token.
  throw new TelegramError(`Telegram ${method} gagal (${code}): ${data && !data.ok ? data.description : res.statusText}`, code);
}

// ---- download --------------------------------------------------------------

// Warm instances reuse file paths instead of calling getFile on every CDN miss.
const pathCache = new Map<string, { path: string; until: number }>();
const PATH_TTL = 50 * 60 * 1000;

async function filePath(fileId: string): Promise<string> {
  const hit = pathCache.get(fileId);
  if (hit && hit.until > Date.now()) return hit.path;
  const file = await call<{ file_path?: string; file_size?: number }>("getFile", { file_id: fileId });
  if (!file.file_path) throw new TelegramError("File terlalu besar untuk Bot API (>20 MB)", 413);
  if (pathCache.size > 2000) pathCache.clear();
  pathCache.set(fileId, { path: file.file_path, until: Date.now() + PATH_TTL });
  return file.file_path;
}

/** Streams a file from Telegram. The caller owns the response body. */
export async function downloadFile(fileId: string): Promise<Response> {
  const { TELEGRAM_BOT_TOKEN } = env.telegram();
  const path = await filePath(fileId);
  const res = await fetch(`${API}/file/bot${TELEGRAM_BOT_TOKEN}/${path}`, { cache: "no-store" });
  if (res.status === 404) pathCache.delete(fileId);
  if (!res.ok || !res.body) throw new TelegramError(`Unduh file gagal (${res.status})`, res.status);
  return res;
}

export async function downloadBuffer(fileId: string): Promise<Buffer> {
  const res = await downloadFile(fileId);
  return Buffer.from(await res.arrayBuffer());
}

// ---- upload ----------------------------------------------------------------

// One queue per chat keeps this process under the per-chat rate limit.
const queues = new Map<string, Promise<unknown>>();

function throttled<T>(chatId: string, task: () => Promise<T>): Promise<T> {
  const { TELEGRAM_SEND_INTERVAL_MS } = env.telegram();
  const prev = queues.get(chatId) ?? Promise.resolve();
  const next = prev.then(task, task);
  queues.set(chatId, next.then(() => sleep(TELEGRAM_SEND_INTERVAL_MS), () => sleep(TELEGRAM_SEND_INTERVAL_MS)));
  return next;
}

export type StoredFile = { file_id: string; file_unique_id: string; bytes: number; message_id: number; chat_id: number };

export function sendDocument(
  chatId: string,
  file: { data: Buffer; name: string; type: string },
  caption?: string,
): Promise<StoredFile> {
  return throttled(chatId, async () => {
    const form = new FormData();
    form.set("chat_id", chatId);
    form.set("disable_notification", "true");
    form.set("disable_content_type_detection", "true");
    if (caption) form.set("caption", caption.slice(0, 1024));
    form.set("document", new Blob([new Uint8Array(file.data)], { type: file.type }), file.name);
    const msg = await call<TgMessage>("sendDocument", form);
    if (!msg.document) throw new TelegramError("Respons sendDocument tanpa dokumen", 500);
    return {
      file_id: msg.document.file_id,
      file_unique_id: msg.document.file_unique_id,
      bytes: msg.document.file_size ?? file.data.length,
      message_id: msg.message_id,
      chat_id: msg.chat.id,
    };
  });
}

export function setWebhook(url: string, secretToken: string) {
  return call<boolean>("setWebhook", {
    url,
    secret_token: secretToken,
    allowed_updates: ["channel_post"],
    drop_pending_updates: false,
    max_connections: 4,
  });
}

export function getMe() {
  return call<{ id: number; username: string }>("getMe", {});
}
