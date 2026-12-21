/**
 * Points the bot's webhook at the deployed site. Run once after the first
 * production deploy, and again if the domain changes.
 *
 *   npm run telegram:webhook -- https://domain-anda.vercel.app
 */
import { env } from "../src/lib/env";
import { getMe, setWebhook } from "../src/lib/telegram";

async function main() {
  const site = process.argv[2] ?? process.env.SITE_URL;
  if (!site?.startsWith("https://")) {
    console.error("Pakai: npm run telegram:webhook -- https://domain-anda (harus https)");
    process.exit(2);
  }
  const me = await getMe();
  const url = new URL("/api/telegram/webhook", site).toString();
  await setWebhook(url, env.telegram().TELEGRAM_WEBHOOK_SECRET);
  console.log(`@${me.username} → ${url}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
