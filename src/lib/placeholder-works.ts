import { MEMBERS, type MemberSlug } from "./members";

/**
 * Sketch-only content: grey tiles standing in for real work until Supabase
 * data is wired into the home page. Nothing here is a real project.
 */
export type PlaceholderWork = {
  id: string;
  member: MemberSlug;
  memberName: string;
  kind: "commission" | "collaboration";
  medium: "photo" | "video";
  ratio: [number, number];
};

const RATIOS: [number, number][] = [
  [4, 5],
  [3, 2],
  [2, 3],
  [1, 1],
  [4, 5],
  [16, 9],
  [3, 4],
];

export const PLACEHOLDER_WORKS: PlaceholderWork[] = Array.from({ length: 22 }, (_, i) => {
  const member = MEMBERS[(i * 3) % MEMBERS.length];
  const ratio = RATIOS[i % RATIOS.length];
  return {
    id: `placeholder-${i + 1}`,
    member: member.slug,
    memberName: member.name,
    kind: i % 3 === 2 ? "collaboration" : "commission",
    medium: ratio[0] === 16 ? "video" : "photo",
    ratio,
  };
});
