import "server-only";
import type { FeaturedView, FrameView, Ratio, WorkCard, WorkView } from "./catalog-types";
import {
  getFeaturedSlides,
  getMemberHandles,
  getPublishedWorks,
  getWork,
  type PublicAsset,
  type WorkSummary,
} from "./data";
import { env } from "./env";
import { instagramHandle } from "./instagram";
import { MEMBERS, type MemberSlug } from "./members";
import { PLACEHOLDER_WORKS, type PlaceholderWork } from "./placeholder-works";

/**
 * What the pages render. With Supabase configured this is real, published work
 * (read through the cached functions in ./data). Without it (local dev, CI) the
 * pages show the placeholder sketch so the layout can still be checked.
 */
export const isSketch = () => !env.hasSupabase();

const DEFAULT_RATIO: Ratio = [4, 5];

const memberName = (slug: MemberSlug) =>
  MEMBERS.find((m) => m.slug === slug)?.name ?? slug;

function ratioOf(asset: PublicAsset | null): Ratio {
  if (asset?.video) return [16, 9];
  return asset && asset.width && asset.height
    ? [asset.width, asset.height]
    : DEFAULT_RATIO;
}

function cardFromSummary(w: WorkSummary): WorkCard {
  return {
    id: w.id,
    slug: w.slug,
    title: w.title,
    member: w.memberSlug,
    memberName: memberName(w.memberSlug),
    kind: w.kind,
    medium: w.cover?.kind === "video" ? "video" : "photo",
    ratio: ratioOf(w.cover),
    cover: w.cover,
  };
}

function cardFromPlaceholder(w: PlaceholderWork): WorkCard {
  return {
    id: w.id,
    slug: w.slug,
    title: w.title,
    member: w.member,
    memberName: w.memberName,
    kind: w.kind,
    medium: w.medium,
    ratio: w.ratio,
    cover: null,
  };
}

function viewFromPlaceholder(w: PlaceholderWork): WorkView {
  return {
    ...cardFromPlaceholder(w),
    memberInstagram: null,
    client: null,
    summary: w.summary,
    place: w.place,
    year: w.year,
    camera: w.camera,
    lenses: w.lenses,
    frames: w.frames.map((f) => ({ ...f, asset: null })),
  };
}

export async function listWorks(): Promise<WorkCard[]> {
  if (isSketch()) return PLACEHOLDER_WORKS.map(cardFromPlaceholder);
  return (await getPublishedWorks()).map(cardFromSummary);
}

/** Slides for the home page; empty in the sketch, so the placeholder frame shows. */
export async function featuredSlides(): Promise<FeaturedView[]> {
  if (isSketch()) return [];
  return (await getFeaturedSlides()).map((s) => {
    const handle = instagramHandle(s.client);
    return {
      id: s.id,
      asset: s.asset,
      photographer: memberName(s.photographer),
      client: handle ? `@${handle}` : s.client?.trim() || null,
    };
  });
}

export type FeedItem = { slug: string; title: string; memberName: string };

/** The navbar's running feed: newest published work first. */
export async function newestWorks(limit = 8): Promise<FeedItem[]> {
  const pick = (w: { slug: string; title: string; memberName: string }) => ({
    slug: w.slug,
    title: w.title,
    memberName: w.memberName,
  });
  if (isSketch()) return PLACEHOLDER_WORKS.slice(0, limit).map(pick);
  return (await getPublishedWorks())
    .toSorted((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, limit)
    .map((w) => pick({ ...w, memberName: memberName(w.memberSlug) }));
}

/** Slugs to prerender. Cache Components needs at least one; an unknown slug 404s. */
export async function workSlugs(): Promise<{ slug: string }[]> {
  const slugs = (await listWorks()).map((w) => ({ slug: w.slug }));
  return slugs.length ? slugs : [{ slug: "_" }];
}

export async function findWork(
  slug: string,
): Promise<{
  work: WorkView;
  previous: WorkCard | null;
  next: WorkCard | null;
} | null> {
  const list = await listWorks();
  const index = list.findIndex((w) => w.slug === slug);
  if (index < 0) return null;
  const neighbours = {
    previous: list[index - 1] ?? null,
    next: list[index + 1] ?? null,
  };

  if (isSketch()) {
    const placeholder = PLACEHOLDER_WORKS.find((w) => w.slug === slug);
    return placeholder
      ? { work: viewFromPlaceholder(placeholder), ...neighbours }
      : null;
  }

  const [w, handles] = await Promise.all([getWork(slug), getMemberHandles()]);
  if (!w) return null;
  const client = w.clientName?.trim();
  const frames: FrameView[] = w.assets.map((a) => ({
    id: a.id,
    ratio: ratioOf(a),
    medium: a.kind === "video" ? "video" : "photo",
    asset: a,
  }));
  return {
    work: {
      ...cardFromSummary(w),
      memberInstagram: handles[w.memberSlug] ?? null,
      client: client
        ? { label: client, instagram: instagramHandle(client) }
        : null,
      summary: w.summary,
      place: w.place,
      year: w.shotOn ? new Date(w.shotOn).getUTCFullYear() : null,
      camera: w.camera,
      lenses: w.lenses,
      frames,
    },
    ...neighbours,
  };
}
