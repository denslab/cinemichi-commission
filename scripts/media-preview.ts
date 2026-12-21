/**
 * Try the compression on your own photos without touching Telegram or Supabase.
 *
 *   npm run media:preview -- ./sample.jpg
 *
 * Writes every rendition to .media-preview/ so you can compare it with the
 * original at 100% zoom, and prints the size saved.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { processImage } from "../src/lib/media/process";

async function main() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error("Pakai: npm run media:preview -- <foto...>");
    process.exit(2);
  }
  const outDir = ".media-preview";
  await mkdir(outDir, { recursive: true });

  for (const file of files) {
    const original = await readFile(file);
    const started = performance.now();
    const result = await processImage(original);
    const ms = Math.round(performance.now() - started);
    const stem = basename(file, extname(file));
    console.log(`${basename(file)}: ${result.width}×${result.height}, ${(original.length / 1e6).toFixed(2)} MB, ${ms} ms`);
    for (const r of result.renditions) {
      const out = join(outDir, `${stem}-${r.w}x${r.h}.webp`);
      await writeFile(out, r.data);
      console.log(`  ${r.w}×${r.h}  ${(r.data.length / 1024).toFixed(0)} KB  → ${out}`);
    }
    console.log(`  placeholder ${result.placeholder.length} B`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
