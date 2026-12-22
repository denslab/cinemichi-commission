import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { env } from "./env";
import { MEMBERS, type MemberSlug } from "./members";
import { supabaseSession } from "./supabase-session";

/**
 * Every admin page and Server Action starts here. The proxy only refreshes the
 * session; this checks it and confirms the account belongs to a member. The
 * database's RLS policies enforce the same rule on every write.
 */
export async function requireMember() {
  await connection();
  if (!env.hasSupabase()) redirect("/login?error=setup");
  const supabase = await supabaseSession();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: slug, error } = await supabase.rpc("current_member");
  if (error || !slug) {
    await supabase.auth.signOut();
    redirect("/login?error=not-member");
  }

  const member = MEMBERS.find((m) => m.slug === slug);
  if (!member) redirect("/login?error=not-member");

  return {
    supabase,
    member: member as { slug: MemberSlug; name: string },
    email: (data.claims.email as string | undefined) ?? null,
  };
}

/**
 * The same check for Route Handlers, which answer with a status code instead
 * of redirecting. Null means: not signed in, or not a member.
 */
export async function memberOrNull() {
  if (!env.hasSupabase()) return null;
  const supabase = await supabaseSession();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: slug, error } = await supabase.rpc("current_member");
  const member = !error && slug ? MEMBERS.find((m) => m.slug === slug) : undefined;
  return member ? { supabase, member: member as { slug: MemberSlug; name: string } } : null;
}
