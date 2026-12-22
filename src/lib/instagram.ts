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

export type ClientCredit = { label: string; instagram: string | null };

/** The Client field holds one or more names separated by commas, e.g. "zzieie, itsrin.dayo". */
export function parseClients(raw: string | null | undefined): ClientCredit[] {
  const seen = new Set<string>();
  return (raw ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({ label: part, instagram: instagramHandle(part) }))
    .filter(({ label, instagram }) => {
      const key = instagram ?? label.toLowerCase();
      return !seen.has(key) && Boolean(seen.add(key));
    });
}

/**
 * How the field is stored: bare usernames, ", " between them, no repeats or
 * stray commas. Over `max` characters it drops whole names, never cuts one short.
 */
export function cleanClients(raw: string | null | undefined, max = Infinity): string | null {
  const names = parseClients(raw).map((c) => c.instagram ?? c.label);
  while (names.join(", ").length > max) names.pop();
  return names.join(", ") || null;
}
