/**
 * Lists the channels the bot has seen, with the ids to put in .env.local
 * (TELEGRAM_SOURCE_CHAT_ID, TELEGRAM_STORAGE_CHAT_ID).
 *
 *   1. Add the bot as an admin of both channels.
 *   2. Post any message in each channel.
 *   3. npm run telegram:chats
 *
 * Needs only TELEGRAM_BOT_TOKEN. Reads updates without confirming them, so
 * nothing is lost. Works only while no webhook is set (local use).
 */
const API = "https://api.telegram.org";

type Chat = { id: number; type: string; title?: string; username?: string };
type Update = { channel_post?: { chat: Chat }; my_chat_member?: { chat: Chat; new_chat_member?: { status: string } } };
type Result<T> = { ok: true; result: T } | { ok: false; error_code: number; description: string };

async function call<T>(token: string, method: string): Promise<T> {
  const res = await fetch(`${API}/bot${token}/${method}`, { cache: "no-store" });
  const data = (await res.json().catch(() => null)) as Result<T> | null;
  if (data?.ok) return data.result;
  // Never include the URL: it carries the bot token.
  const code = data && !data.ok ? data.error_code : res.status;
  const why = data && !data.ok ? data.description : res.statusText;
  throw new Error(`Telegram ${method} failed (${code}): ${why}`);
}

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN is empty in .env.local. Paste the token from @BotFather first.");
    process.exit(2);
  }

  const me = await call<{ username: string }>(token, "getMe");
  const updates = await call<Update[]>(token, "getUpdates?allowed_updates=" + encodeURIComponent('["channel_post","my_chat_member"]'));

  const chats = new Map<number, { chat: Chat; admin?: boolean }>();
  for (const u of updates) {
    if (u.channel_post) chats.set(u.channel_post.chat.id, { ...chats.get(u.channel_post.chat.id), chat: u.channel_post.chat });
    if (u.my_chat_member) {
      const status = u.my_chat_member.new_chat_member?.status;
      chats.set(u.my_chat_member.chat.id, { chat: u.my_chat_member.chat, admin: status === "administrator" });
    }
  }

  console.log(`Bot @${me.username}`);
  const channels = [...chats.values()].filter((c) => c.chat.type === "channel");
  if (channels.length === 0) {
    console.log("No channels seen yet. Make the bot an admin of both channels, post a message in each, then run this again.");
    return;
  }
  for (const { chat, admin } of channels) {
    const note = admin === false ? "  (bot is not an admin here)" : "";
    console.log(`${String(chat.id).padEnd(16)} ${chat.title ?? chat.username ?? "(untitled)"}${note}`);
  }
  console.log("\nPut the photo channel's id in TELEGRAM_SOURCE_CHAT_ID and the storage channel's in TELEGRAM_STORAGE_CHAT_ID.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
