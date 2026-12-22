import { revalidatePath, revalidateTag } from "next/cache";
import { canFeature, memberOrNull } from "@/lib/admin";
import { TAGS } from "@/lib/data";
import { instagramHandle } from "@/lib/instagram";
import { ingestImage } from "@/lib/media/ingest";
import { MEMBERS } from "@/lib/members";

/**
 * Upload on the Featured page: the photo takes the usual Telegram path with no
 * work attached, then becomes the last slide. Only the curator (can_feature)
 * gets this far; the table's RLS refuses everyone else as well.
 */

export const maxDuration = 120;

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const auth = await memberOrNull();
  if (!auth) return fail(401, "Your session ended. Sign in again, then retry.");
  const { supabase } = auth;
  if (!(await canFeature(supabase))) return fail(403, "Only the curator can add featured photos.");

  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return fail(400, "No photo in the request.");
  if (!TYPES.has(file.type)) return fail(415, "Use JPEG, PNG, WebP or AVIF.");
  if (file.size > MAX_BYTES) return fail(413, "Photo is over 4 MB after resizing.");

  const photographer = String(form?.get("photographer") ?? "");
  if (!MEMBERS.some((m) => m.slug === photographer)) return fail(400, "Pick the photographer.");
  const rawClient = String(form?.get("client") ?? "").trim().slice(0, 120);
  const client = rawClient ? (instagramHandle(rawClient) ?? rawClient) : null;

  const result = await ingestImage({
    original: Buffer.from(await file.arrayBuffer()),
    source: null,
    fileName: file.name || "featured.jpg",
  });
  if (result.status === "failed") return fail(502, result.error);

  const { data: already } = await supabase
    .from("featured_slides")
    .select("id")
    .eq("asset_id", result.assetId)
    .maybeSingle();
  if (already) return Response.json({ status: "duplicate" });

  const { count } = await supabase.from("featured_slides").select("id", { count: "exact", head: true });
  const { error } = await supabase
    .from("featured_slides")
    .insert({ asset_id: result.assetId, photographer, client, sort_order: count ?? 0 });
  if (error) return fail(500, "The photo uploaded but couldn't be added to the slideshow. Add it from the list below.");

  revalidateTag(TAGS.featured, "max");
  revalidatePath("/admin/featured");
  return Response.json({ status: "ready" });
}
