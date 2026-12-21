/** Cinemichi Production members. Each one manages only the works under their own name. */
export const MEMBERS = [
  { slug: "deny", name: "Deny" },
  { slug: "vincent", name: "Vincent" },
  { slug: "audie", name: "Audie" },
  { slug: "richie", name: "Richie" },
  { slug: "daud", name: "Daud" },
] as const;

export type MemberSlug = (typeof MEMBERS)[number]["slug"];
