import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Refreshes the admin's Supabase session cookies and sends signed-out
 * visitors to /login. Runs on /admin only, so public pages stay static and
 * CDN-cached (no per-visit work, no session cookies in shared caches).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    return NextResponse.redirect(new URL("/login?error=setup", request.url));

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet)
          request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet)
          response.cookies.set(name, value, options);
        // Cache-Control / Expires / Pragma, so no CDN ever stores a session.
        for (const [header, value] of Object.entries(headers ?? {}))
          response.headers.set(header, value);
      },
    },
  });

  // Nothing may run between createServerClient and getClaims (Supabase SSR guide).
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    const login = new URL("/login", request.url);
    const redirect = NextResponse.redirect(login);
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
