"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { cleanClients } from "@/lib/instagram";
import { z } from "zod";
import { requireMember } from "@/lib/admin";
import { TAGS } from "@/lib/data";

export type FormState = {
  error?: string;
  fields?: Partial<Record<keyof WorkInput, string>>;
};

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((v) => v || null);

const workSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the work a title.")
    .max(120, "Keep it under 120 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and single hyphens, e.g. wood-dragon.",
    )
    .max(80, "Keep it under 80 characters."),
  kind: z.enum(["commission", "collaboration"]),
  // One or more, separated by commas; "@x" or a profile link is stored as "x".
  // Cleaned first, so the limit counts what is stored.
  client_name: z
    .string()
    .transform((v) => cleanClients(v) ?? "")
    .pipe(optional(120)),
  summary: optional(600),
  shot_on: z
    .string()
    .trim()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Pick a date.")
    .transform((v) => v || null),
  place: optional(80),
  camera: optional(80),
  lenses: z
    .string()
    .transform((v) =>
      v
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().max(80, "Keep each lens under 80 characters."))
        .max(6, "List up to 6 lenses."),
    ),
  published: z.boolean(),
});
type WorkInput = z.infer<typeof workSchema>;

function parse(form: FormData) {
  return workSchema.safeParse({
    title: form.get("title") ?? "",
    slug: form.get("slug") ?? "",
    kind: form.get("kind") ?? "commission",
    client_name: form.get("client_name") ?? "",
    summary: form.get("summary") ?? "",
    shot_on: form.get("shot_on") ?? "",
    place: form.get("place") ?? "",
    camera: form.get("camera") ?? "",
    lenses: form.get("lenses") ?? "",
    published: form.get("published") === "on",
  });
}

function fieldErrors(error: z.ZodError): FormState {
  const fields: FormState["fields"] = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof WorkInput;
    fields[key] ??= issue.message;
  }
  return { error: "Check the highlighted fields.", fields };
}

/** Public pages read through 'use cache'; this marks them stale after an edit. */
/**
 * Back to the photo list. The URL differs only by #photos, which the router
 * treats as a scroll and would not refetch, so the edit page is revalidated
 * first: the new cover and order show without a reload.
 */
function backToPhotos(workId: string): never {
  revalidatePath(`/admin/works/${workId}`);
  redirect(`/admin/works/${workId}#photos`);
}

function refreshSite(...slugs: string[]) {
  revalidateTag(TAGS.works, "max");
  for (const slug of slugs) revalidateTag(TAGS.work(slug), "max");
}

const SLUG_TAKEN: FormState = {
  error: "Check the highlighted fields.",
  fields: { slug: "Another work already uses this slug." },
};

export async function createWork(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { supabase, member } = await requireMember();
  const parsed = parse(form);
  if (!parsed.success) return fieldErrors(parsed.error);

  const { data, error } = await supabase
    .from("works")
    .insert({ ...parsed.data, member_slug: member.slug })
    .select("id")
    .single();
  if (error)
    return error.code === "23505"
      ? SLUG_TAKEN
      : { error: "Couldn't save the work. Try again." };

  refreshSite(parsed.data.slug);
  redirect(`/admin/works/${data.id}?saved=1`);
}

export async function updateWork(
  id: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const { supabase } = await requireMember();
  const parsed = parse(form);
  if (!parsed.success) return fieldErrors(parsed.error);

  const { data: before } = await supabase
    .from("works")
    .select("slug")
    .eq("id", id)
    .maybeSingle();
  if (!before)
    return { error: "This work no longer exists, or it isn't yours." };

  const { error } = await supabase
    .from("works")
    .update(parsed.data)
    .eq("id", id);
  if (error)
    return error.code === "23505"
      ? SLUG_TAKEN
      : { error: "Couldn't save the work. Try again." };

  refreshSite(before.slug, parsed.data.slug);
  redirect(`/admin/works/${id}?saved=1`);
}

export async function deleteWork(id: string) {
  const { supabase } = await requireMember();
  const { data } = await supabase
    .from("works")
    .delete()
    .eq("id", id)
    .select("slug")
    .maybeSingle();
  if (data) refreshSite(data.slug);
  redirect("/admin?deleted=1");
}

export async function setCover(workId: string, assetId: string) {
  const { supabase } = await requireMember();
  const { data } = await supabase
    .from("works")
    .update({ cover_asset_id: assetId })
    .eq("id", workId)
    .select("slug")
    .maybeSingle();
  if (data) refreshSite(data.slug);
  backToPhotos(workId);
}

/** Moves one photo up or down, then rewrites every photo's position 0..n. */
export async function moveAsset(
  workId: string,
  assetId: string,
  direction: "up" | "down",
) {
  const { supabase } = await requireMember();
  const { data: work } = await supabase
    .from("works")
    .select("slug")
    .eq("id", workId)
    .maybeSingle();
  const { data: assets } = await supabase
    .from("assets")
    .select("id")
    .eq("work_id", workId)
    .order("sort_order")
    .order("created_at");
  if (!work || !assets) backToPhotos(workId);

  const order = assets.map((a) => a.id as string);
  const from = order.indexOf(assetId);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from >= 0 && to >= 0 && to < order.length) {
    [order[from], order[to]] = [order[to], order[from]];
    await Promise.all(
      order.map((id, i) =>
        supabase
          .from("assets")
          .update({ sort_order: i })
          .eq("id", id)
          .eq("work_id", workId),
      ),
    );
    refreshSite(work.slug);
  }
  backToPhotos(workId);
}
