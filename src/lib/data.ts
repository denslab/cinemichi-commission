import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "./env";
import type { MemberSlug } from "./members";
import { renditionUrl } from "./media/url";
import { supabasePublic } from "./supabase";

/**
 * Every public read goes through here and is cached by Next ('use cache').
 * Supabase is queried only when a tag is revalidated (ingest, the database
 * trigger, or the weekly safety net in the "catalog" profile), not per visit.
 */

export const TAGS = {
  works: "works",
  work: (slug: string) => `work:${slug}`,
  members: "members",
  featured: "featured",
} as const;

export type Source = { src: string; w: number; h: number };
export type PublicAsset = {
  id: string;
  kind: "image" | "video";
  width: number;
  height: number;
  alt: string | null;
  caption: string | null;
  placeholder: string | null;
  sources: Source[]; // smallest → largest
  video: { provider: "youtube" | "vimeo"; id: string } | null;
};
export type WorkSummary = {
  id: string;
  slug: string;
  memberSlug: MemberSlug;
  kind: "commission" | "collaboration";
  title: string;
  clientName: string | null;
  summary: string | null;
  shotOn: string | null;
  place: string | null;
  camera: string | null;
  lenses: string[];
  cover: PublicAsset | null;
  /** ISO time; null only for rows published before the column was set. */
  publishedAt: string | null;
};
export type Work = WorkSummary & { assets: PublicAsset[] };

type AssetRow = {
  id: string;
  kind: "image" | "video";
  width: number | null;
  height: number | null;
  alt: string | null;
  caption: string | null;
  placeholder: string | null;
  variants: { w: number; h: number; file_id: string }[];
  video: PublicAsset["video"];
};

const ASSET_COLS = "id, kind, width, height, alt, caption, placeholder, variants, video";

function toAsset(row: AssetRow): PublicAsset {
  return {
    id: row.id,
    kind: row.kind,
    width: row.width ?? 0,
    height: row.height ?? 0,
    alt: row.alt,
    caption: row.caption,
    placeholder: row.placeholder,
    sources: [...row.variants].sort((a, b) => a.w - b.w).map((v) => ({ src: renditionUrl(v.file_id), w: v.w, h: v.h })),
    video: row.video,
  };
}

type WorkRow = {
  id: string;
  slug: string;
  member_slug: MemberSlug;
  kind: WorkSummary["kind"];
  title: string;
  client_name: string | null;
  summary: string | null;
  shot_on: string | null;
  place: string | null;
  camera: string | null;
  lenses: string[] | null;
  published_at: string | null;
  cover: AssetRow | null;
};

const WORK_COLS = `id, slug, member_slug, kind, title, client_name, summary, shot_on, place, camera, lenses, published_at, cover:assets!works_cover_asset_fk(${ASSET_COLS})`;

function toSummary(row: WorkRow): WorkSummary {
  return {
    id: row.id,
    slug: row.slug,
    memberSlug: row.member_slug,
    kind: row.kind,
    title: row.title,
    clientName: row.client_name,
    summary: row.summary,
    shotOn: row.shot_on,
    place: row.place,
    camera: row.camera,
    lenses: row.lenses ?? [],
    cover: row.cover ? toAsset(row.cover) : null,
    publishedAt: row.published_at,
  };
}

export async function getPublishedWorks(): Promise<WorkSummary[]> {
  "use cache";
  cacheLife("catalog");
  cacheTag(TAGS.works);

  if (!env.hasSupabase()) return [];
  const { data, error } = await supabasePublic()
    .from("works")
    .select(WORK_COLS)
    .eq("published", true)
    .order("sort_order")
    .order("published_at", { ascending: false });
  if (error) throw new Error(`Supabase works: ${error.message}`);
  return (data as unknown as WorkRow[]).map(toSummary);
}

export async function getWork(slug: string): Promise<Work | null> {
  "use cache";
  cacheLife("catalog");
  cacheTag(TAGS.works, TAGS.work(slug));

  if (!env.hasSupabase()) return null;
  const { data, error } = await supabasePublic()
    .from("works")
    .select(`${WORK_COLS}, assets:assets!assets_work_id_fkey(${ASSET_COLS}, sort_order, created_at)`)
    .eq("slug", slug)
    .eq("published", true)
    .order("sort_order", { referencedTable: "assets" })
    .order("created_at", { referencedTable: "assets" })
    .maybeSingle();
  if (error) throw new Error(`Supabase work ${slug}: ${error.message}`);
  if (!data) return null;
  const row = data as unknown as WorkRow & { assets: AssetRow[] };
  return { ...toSummary(row), assets: row.assets.map(toAsset) };
}

/** Each member's Instagram handle (without @), from the public members.instagram column. */
export async function getMemberHandles(): Promise<Partial<Record<MemberSlug, string>>> {
  "use cache";
  cacheLife("catalog");
  cacheTag(TAGS.members);

  if (!env.hasSupabase()) return {};
  const { data, error } = await supabasePublic()
    .from("members")
    .select("slug, instagram");
  if (error) throw new Error(`Supabase members: ${error.message}`);
  return Object.fromEntries(
    (data as { slug: MemberSlug; instagram: string | null }[])
      .filter((m) => m.instagram)
      .map((m) => [m.slug, m.instagram as string]),
  );
}

export type FeaturedSlide = {
  id: string;
  asset: PublicAsset;
  photographer: MemberSlug;
  client: string | null;
};

/** The home page slideshow, in the curator's order. */
export async function getFeaturedSlides(): Promise<FeaturedSlide[]> {
  "use cache";
  cacheLife("catalog");
  // The database trigger posts "works" for every change, featured_slides included.
  cacheTag(TAGS.works, TAGS.featured);

  if (!env.hasSupabase()) return [];
  const { data, error } = await supabasePublic()
    .from("featured_slides")
    .select(`id, photographer, client, asset:assets(${ASSET_COLS})`)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Supabase featured: ${error.message}`);
  return (data as unknown as { id: string; photographer: MemberSlug; client: string | null; asset: AssetRow | null }[])
    .filter((row) => row.asset && row.asset.variants.length)
    .map((row) => ({
      id: row.id,
      asset: toAsset(row.asset as AssetRow),
      photographer: row.photographer,
      client: row.client,
    }));
}
