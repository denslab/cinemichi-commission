import { z } from "zod";

/**
 * Server environment, read lazily so `next build` and lint work without
 * secrets. Every getter validates on first use and throws a readable error.
 * No value here may reach the browser: none use the NEXT_PUBLIC_ prefix.
 */

const supabaseSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
});

const supabaseAdminSchema = supabaseSchema.extend({
  SUPABASE_SECRET_KEY: z.string().min(20),
});

const telegramSchema = z.object({
  TELEGRAM_BOT_TOKEN: z.string().regex(/^\d+:[\w-]{30,}$/, "format token bot salah"),
  // Channel tempat Telegram Drive menyimpan file asli (bot harus admin).
  TELEGRAM_SOURCE_CHAT_ID: z.string().regex(/^-?\d+$/),
  // Channel privat terpisah untuk varian web (webp hasil kompresi).
  TELEGRAM_STORAGE_CHAT_ID: z.string().regex(/^-?\d+$/),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(24),
  // Jeda antar-upload ke satu chat. Bot dibatasi ±20 pesan/menit per channel.
  TELEGRAM_SEND_INTERVAL_MS: z.coerce.number().int().min(0).default(3100),
});

const mediaSchema = z.object({
  MEDIA_SIGNING_SECRET: z.string().min(24),
  // Kosong = path relatif di domain yang sama (Vercel). Bisa diarahkan ke
  // proxy lain (mis. Cloudflare Worker) tanpa ubah kode.
  MEDIA_BASE_URL: z.string().default(""),
});

const revalidateSchema = z.object({
  REVALIDATE_SECRET: z.string().min(24),
});

function read<T extends z.ZodType>(schema: T, name: string): z.infer<T> {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`[env] ${name} belum lengkap: ${fields}. Lihat .env.example.`);
  }
  return parsed.data;
}

export const env = {
  supabase: () => read(supabaseSchema, "Supabase"),
  supabaseAdmin: () => read(supabaseAdminSchema, "Supabase (admin)"),
  telegram: () => read(telegramSchema, "Telegram"),
  media: () => read(mediaSchema, "Media"),
  revalidate: () => read(revalidateSchema, "Revalidate"),
  hasSupabase: () => supabaseSchema.safeParse(process.env).success,
};
