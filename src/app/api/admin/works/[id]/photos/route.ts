import { revalidatePath, revalidateTag } from "next/cache";
import { memberOrNull } from "@/lib/admin";
import { TAGS } from "@/lib/data";
import { ingestImage } from "@/lib/media/ingest";

/**
 * Upload button on the edit page. The browser has already shrunk the photo to
 * at most 2560 px (Vercel caps a request body at 4.5 MB), so one request
 * carries one photo. It then takes the same path as `npm run ingest`: the file
 * goes to the Telegram Drive channel, its renditions to the storage channel.
 */

// One photo is five Telegram uploads spaced ~3 s apart.
export const maxDuration = 120;

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request, ctx: RouteContext<"/api/admin/works/[id]/photos">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(404, "Work not found.");

  const auth = await memberOrNull();
  if (!auth) return fail(401, "Your session ended. Sign in again, then retry.");
  const { supabase, member } = auth;

  // RLS lets members read published works of others, so check the owner here.
  const { data: work } = await supabase.from("works").select("id, slug, member_slug").eq("id", id).maybeSingle();
  if (!work || work.member_slug !== member.slug) return fail(404, "Work not found.");

  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return fail(400, "No photo in the request.");
  if (!TYPES.has(file.type)) return fail(415, "Use JPEG, PNG, WebP or AVIF.");
  if (file.size > MAX_BYTES) return fail(413, "Photo is over 4 MB after resizing.");

  const result = await ingestImage({
    original: Buffer.from(await file.arrayBuffer()),
    source: null,
    fileName: file.name || "upload.jpg",
    workSlug: work.slug,
  });
  if (result.status === "failed") return fail(502, result.error);

  if (result.status === "ready") {
    // Put the new photo last; ingest leaves every photo at position 0.
    const { count } = await supabase.from("assets").select("id", { count: "exact", head: true }).eq("work_id", id);
    await supabase.from("assets").update({ sort_order: Math.max(0, (count ?? 1) - 1) }).eq("id", result.assetId).eq("work_id", id);
    revalidateTag(TAGS.works, "max");
    revalidateTag(TAGS.work(work.slug), "max");
    revalidatePath(`/admin/works/${id}`);
  }
  return Response.json({ status: result.status });
}
