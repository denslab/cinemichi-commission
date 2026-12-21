/**
 * Bulk import from this computer (no Vercel compute, no 20 MB Bot API limit).
 *
 *   npm run ingest -- ./export/wedding-rani --work wedding-rani
 *   npm run ingest -- foto1.jpg foto2.jpg
 *
 * Each original goes to the Telegram Drive channel (so it shows up in the
 * app), its web renditions to the storage channel, and its row to Supabase.
 * Re-running on the same folder skips photos already imported.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { ingestImage } from "../src/lib/media/ingest";

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".avif"]);
const BOT_UPLOAD_LIMIT = 50 * 1024 * 1024;

async function collect(paths: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const p of paths) {
    const s = await stat(p);
    if (s.isDirectory()) {
      const entries = (await readdir(p)).filter((n) => !n.startsWith(".")).sort();
      out.push(...(await collect(entries.map((n) => join(p, n)))));
    } else if (IMAGE_EXT.has(extname(p).toLowerCase())) {
      out.push(p);
    }
  }
  return out;
}

async function revalidate(tags: string[]) {
  const site = process.env.SITE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!site || !secret) return console.log("SITE_URL/REVALIDATE_SECRET kosong: cache situs tidak di-refresh dari sini.");
  const res = await fetch(new URL("/api/revalidate", site), {
    method: "POST",
    headers: { "content-type": "application/json", "x-revalidate-secret": secret },
    body: JSON.stringify({ tags }),
  });
  console.log(`revalidate ${tags.join(", ")}: ${res.status}`);
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { work: { type: "string", short: "w" } },
  });
  if (positionals.length === 0) {
    console.error("Pakai: npm run ingest -- <folder|file...> [--work slug]");
    process.exit(2);
  }

  const files = await collect(positionals);
  console.log(`${files.length} gambar${values.work ? ` → #${values.work}` : " → inbox (tanpa karya)"}`);
  const tally = { ready: 0, duplicate: 0, failed: 0, bytes: 0 };

  for (const [i, file] of files.entries()) {
    const original = await readFile(file);
    const tag = `[${i + 1}/${files.length}] ${basename(file)}`;
    if (original.length > BOT_UPLOAD_LIMIT) {
      console.log(`${tag}: dilewati, ${(original.length / 1e6).toFixed(1)} MB > 50 MB (batas upload Bot API)`);
      tally.failed++;
      continue;
    }
    const result = await ingestImage({ original, source: null, fileName: basename(file), workSlug: values.work });
    tally[result.status]++;
    if (result.status === "ready") {
      tally.bytes += result.bytes;
      console.log(`${tag}: ok, ${result.renditions} ukuran, ${(result.bytes / 1e6).toFixed(2)} MB total web`);
    } else if (result.status === "duplicate") {
      console.log(`${tag}: sudah ada, dilewati`);
    } else {
      console.log(`${tag}: GAGAL ${result.error}`);
    }
  }

  console.log(`selesai: ${tally.ready} baru, ${tally.duplicate} duplikat, ${tally.failed} gagal`);
  if (tally.ready > 0) await revalidate(values.work ? ["works", `work:${values.work}`] : ["works"]);
  if (tally.failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
