"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireCurator } from "@/lib/admin";
import { TAGS } from "@/lib/data";
import { instagramHandle } from "@/lib/instagram";
import { MEMBERS } from "@/lib/members";

const UUID = /^[0-9a-f-]{36}$/i;

function done(note?: string): never {
  revalidateTag(TAGS.featured, "max");
  revalidatePath("/admin/featured");
  redirect(note ? `/admin/featured?${note}=1` : "/admin/featured");
}

const cleanClient = (raw: FormDataEntryValue | null) => {
  const v = String(raw ?? "").trim().slice(0, 120);
  return v ? (instagramHandle(v) ?? v) : null;
};

/** Adds an existing photo as the last slide, crediting its work's member and client. */
export async function addSlide(form: FormData) {
  const { supabase } = await requireCurator();
  const assetId = String(form.get("asset_id") ?? "");
  if (!UUID.test(assetId)) done();

  const { data: asset } = await supabase
    .from("assets")
    .select("id, work:works!assets_work_id_fkey(member_slug, client_name)")
    .eq("id", assetId)
    .maybeSingle();
  if (!asset) done();
  const work = asset.work as unknown as { member_slug: string; client_name: string | null } | null;

  const { count } = await supabase.from("featured_slides").select("id", { count: "exact", head: true });
  await supabase.from("featured_slides").insert({
    asset_id: assetId,
    photographer: work?.member_slug ?? "deny",
    client: cleanClient(work?.client_name ?? null),
    sort_order: count ?? 0,
  });
  done("added");
}

export async function updateSlide(form: FormData) {
  const { supabase } = await requireCurator();
  const id = String(form.get("id") ?? "");
  const photographer = String(form.get("photographer") ?? "");
  if (!UUID.test(id) || !MEMBERS.some((m) => m.slug === photographer)) done();
  await supabase
    .from("featured_slides")
    .update({ photographer, client: cleanClient(form.get("client")) })
    .eq("id", id);
  done("saved");
}

/** Swaps a slide with its neighbour, then renumbers 0..n-1. */
export async function moveSlide(form: FormData) {
  const { supabase } = await requireCurator();
  const id = String(form.get("id") ?? "");
  const dir = form.get("dir") === "up" ? -1 : 1;
  const { data: rows } = await supabase
    .from("featured_slides")
    .select("id")
    .order("sort_order")
    .order("created_at");
  const ids = (rows ?? []).map((r) => r.id as string);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) done();
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(
    ids.map((slideId, n) => supabase.from("featured_slides").update({ sort_order: n }).eq("id", slideId)),
  );
  done();
}

/** Removes the slide only. The photo stays in Telegram and in its work. */
export async function removeSlide(form: FormData) {
  const { supabase } = await requireCurator();
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) done();
  await supabase.from("featured_slides").delete().eq("id", id);
  done("removed");
}

/**
 * Deletes a photo's database row from the "Add from photos" list. RLS allows it
 * only for photos with no work or in the curator's own works; the Telegram
 * copies stay.
 */
export async function deletePhoto(form: FormData) {
  const { supabase } = await requireCurator();
  const assetId = String(form.get("asset_id") ?? "");
  if (!UUID.test(assetId)) done();

  const { data: asset } = await supabase
    .from("assets")
    .select("id, work:works!assets_work_id_fkey(slug)")
    .eq("id", assetId)
    .maybeSingle();
  const { data: gone } = await supabase.from("assets").delete().eq("id", assetId).select("id");
  if (!gone?.length) done("not-deleted");

  const slug = (asset?.work as unknown as { slug: string } | null)?.slug;
  revalidateTag(TAGS.works, "max");
  if (slug) revalidateTag(TAGS.work(slug), "max");
  done("deleted");
}
