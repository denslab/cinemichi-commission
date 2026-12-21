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
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env.supabase();
  const cookieStore = await cookies();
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
