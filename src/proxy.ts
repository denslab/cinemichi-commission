import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Refreshes the admin's Supabase session cookies, sends signed-out visitors
 * on /admin to /login, and sends signed-in visitors on /login to /admin.
 * Runs on those two paths only, so public pages stay static and CDN-cached
 * (no per-visit work, no session cookies in shared caches).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const onLogin = request.nextUrl.pathname === "/login";
  if (!url || !key)
    return onLogin
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/login?error=setup", request.url));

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

  const signedIn = Boolean(data?.claims);
  // Already where they belong: the panel when signed in, the sign-in page when not.
  if (signedIn !== onLogin) return response;

  const redirect = NextResponse.redirect(
    new URL(signedIn ? "/admin" : "/login", request.url),
  );
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  for (const [header, value] of response.headers)
    if (/^(cache-control|expires|pragma)$/i.test(header))
      redirect.headers.set(header, value);
  return redirect;
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
