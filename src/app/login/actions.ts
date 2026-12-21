"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { supabaseSession } from "@/lib/supabase-session";

/** This site's own origin. Supabase only redirects to URLs on its allowlist anyway. */
async function origin() {
  const h = await headers();
  const fromOrigin = h.get("origin");
  if (fromOrigin) return fromOrigin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

/** Starts Google sign-in (PKCE). The code verifier cookie is set here, server-side. */
export async function signInWithGoogle() {
  if (!env.hasSupabase()) redirect("/login?error=setup");
  const supabase = await supabaseSession();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await origin()}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await supabaseSession();
  await supabase.auth.signOut();
  redirect("/login?signed-out=1");
}
