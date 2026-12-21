import { MEMBERS, type MemberSlug } from "./members";

/**
 * Sketch-only content: grey tiles standing in for real work until Supabase
 * data is wired into the pages. Nothing here is a real project.
 */
export type Ratio = [number, number];

export type PlaceholderFrame = { id: string; ratio: Ratio; medium: "photo" | "video" };

export type PlaceholderWork = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  member: MemberSlug;
  memberName: string;
  kind: "commission" | "collaboration";
  medium: "photo" | "video";
  /** Cover ratio, used by the gallery tile. */
  ratio: Ratio;
  place: string;
  year: number;
  camera: string;
  lenses: string[];
  frames: PlaceholderFrame[];
};

const RATIOS: Ratio[] = [
  [4, 5],
  [3, 2],
  [2, 3],
  [1, 1],
  [4, 5],
  [16, 9],
  [3, 4],
];

/** Frame sequences for the detail page: a mix of landscapes and portrait pairs. */
const SEQUENCES: Ratio[][] = [
  [[3, 2], [2, 3], [2, 3], [3, 2], [2, 3], [3, 2]],
  [[2, 3], [2, 3], [3, 2], [4, 5], [4, 5], [3, 2], [2, 3]],
  [[3, 2], [3, 2], [4, 5], [4, 5], [1, 1]],
  [[4, 5], [4, 5], [3, 2], [2, 3], [3, 2], [2, 3], [2, 3], [3, 2]],
];

const pad = (n: number) => String(n).padStart(2, "0");

export const PLACEHOLDER_WORKS: PlaceholderWork[] = Array.from({ length: 22 }, (_, i) => {
  const member = MEMBERS[(i * 3) % MEMBERS.length];
  const ratio = RATIOS[i % RATIOS.length];
  const medium = ratio[0] === 16 ? "video" : "photo";
  const stills = SEQUENCES[i % SEQUENCES.length];
  const frames: PlaceholderFrame[] = [
    ...(medium === "video" ? [{ ratio: [16, 9] as Ratio, medium: "video" as const }] : []),
    ...stills.map((r) => ({ ratio: r, medium: "photo" as const })),
  ].map((f, j) => ({ ...f, id: `${i + 1}-${j + 1}` }));

  return {
    id: `placeholder-${i + 1}`,
    slug: `untitled-${pad(i + 1)}`,
    title: `Untitled project ${pad(i + 1)}`,
    summary: "Placeholder summary. The member writes one or two lines about the shoot here.",
    member: member.slug,
    memberName: member.name,
    kind: i % 3 === 2 ? "collaboration" : "commission",
    medium,
    ratio,
    place: "City",
    year: 2026 - (i % 3),
    camera: "Camera body",
    lenses: i % 2 ? ["Lens one", "Lens two"] : ["Lens one"],
    frames,
  };
});

export function getPlaceholderWork(slug: string) {
  const index = PLACEHOLDER_WORKS.findIndex((w) => w.slug === slug);
  if (index < 0) return null;
  return {
    work: PLACEHOLDER_WORKS[index],
    previous: PLACEHOLDER_WORKS[index - 1] ?? null,
    next: PLACEHOLDER_WORKS[index + 1] ?? null,
  };
}
