import { NextResponse, type NextRequest } from "next/server";
import { supabaseSession } from "@/lib/supabase-session";

/**
 * Google → Supabase → here with ?code=. Exchanges it for a session cookie,
 * then lets the account in only if it belongs to one of the five members.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin));

  if (!code)
    return to(url.searchParams.has("error") ? "/login?error=oauth" : "/login");

  const supabase = await supabaseSession();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return to("/login?error=oauth");

  const { data: member } = await supabase.rpc("current_member");
  if (!member) {
    await supabase.auth.signOut();
    return to("/login?error=not-member");
  }
  return to("/admin");
}
