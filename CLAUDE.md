@AGENTS.md

# Commission by Cinemichi Production

Denslab project. Read `docs/ARCHITECTURE.md` before touching media, caching or data code.

- Design work goes through the **impeccable** skill (see the parent Denslab CLAUDE.md). The current pages are infrastructure placeholders.
- Never serve photos through `next/image` optimization; use `src/components/photo.tsx`. Keep `images.unoptimized: true`.
- Public reads only through `src/lib/data.ts` (`'use cache'` + `cacheTag`). Never query Supabase per request or from the browser.
- Rendition URLs are immutable. Changing bytes means a new Telegram upload and a new `file_id`, never overwriting.
- After changing works/assets from code, call `revalidateTag(tag, "max")` with tags from `TAGS`.
- Secrets never use `NEXT_PUBLIC_`. The bot token must never appear in logs or error messages.
