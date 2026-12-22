/**
 * Instagram usernames as members type them: "itsrin.dayo", "@itsrin.dayo" or a
 * profile link all become "itsrin.dayo". Anything else (a plain client name
 * with spaces) is not a username and gets no link.
 */
export function instagramHandle(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const handle = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "")
    .toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(handle) ? handle : null;
}

export const instagramUrl = (handle: string) =>
  `https://www.instagram.com/${handle}/`;
