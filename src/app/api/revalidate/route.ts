import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { env } from "@/lib/env";

/**
 * On-demand revalidation. Called by the Supabase trigger (pg_net) and the
 * ingest CLI. Stale pages keep being served while fresh ones render, so a
 * revalidation never makes a visitor wait.
 *
 * POST { "tags": ["works", "work:slug"] }  header x-revalidate-secret
 */

const ALLOWED = /^(works|featured|members|work:[a-z0-9-]+)$/;

export async function POST(req: Request) {
  const given = Buffer.from(req.headers.get("x-revalidate-secret") ?? "");
  const expected = Buffer.from(env.revalidate().REVALIDATE_SECRET);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("forbidden", { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { tags?: unknown } | null;
  const tags = Array.isArray(body?.tags) ? body.tags.filter((t): t is string => typeof t === "string" && ALLOWED.test(t)) : [];
  if (tags.length === 0) return Response.json({ ok: false, error: "no valid tags" }, { status: 400 });

  for (const tag of tags.slice(0, 50)) revalidateTag(tag, "max");
  return Response.json({ ok: true, revalidated: tags });
}
