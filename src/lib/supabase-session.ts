import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { env } from "./env";

/**
 * Cookie-based Supabase client for the signed-in admin (publishable key + the
 * member's session, so RLS applies). Only for /admin, /login actions and
 * /auth routes: it reads cookies, so it must never run inside 'use cache'.
 * Public pages keep using supabasePublic() through src/lib/data.ts.
 */
export async function supabaseSession() {
  // cookies() first: it marks the route dynamic, so a build without Supabase
  // env (CI) never reaches env.supabase() while prerendering.
  const cookieStore = await cookies();
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env.supabase();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet)
            cookieStore.set(name, value, options);
        } catch {
          // Server Components can't set cookies; src/proxy.ts refreshes the session on /admin.
        }
      },
    },
  });
}
