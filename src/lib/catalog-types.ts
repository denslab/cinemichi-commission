import type { PublicAsset } from "./data";
import type { MemberSlug } from "./members";

/** View models the pages render. Built in src/lib/catalog.ts from Supabase or, without Supabase, from placeholders. */

export type Ratio = [number, number];

export type WorkCard = {
  id: string;
  slug: string;
  title: string;
  member: MemberSlug;
  memberName: string;
  kind: "commission" | "collaboration";
  medium: "photo" | "video";
  /** Cover ratio; drives the gallery tile's height before the image loads. */
  ratio: Ratio;
  cover: PublicAsset | null;
};

export type FrameView = {
  id: string;
  ratio: Ratio;
  medium: "photo" | "video";
  /** Null for placeholders. */
  asset: PublicAsset | null;
};

export type WorkView = WorkCard & {
  /** Without @; null when unknown (placeholders, or no handle on record). */
  memberInstagram: string | null;
  /** What the member typed; instagram is set when it reads as a username. */
  client: { label: string; instagram: string | null } | null;
  summary: string | null;
  place: string | null;
  year: number | null;
  camera: string | null;
  lenses: string[];
  frames: FrameView[];
};

export type FeaturedView = {
  id: string;
  asset: PublicAsset;
  photographer: string;
  /** "@handle" when the client was typed as an Instagram username. */
  client: string | null;
};
