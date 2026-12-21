import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

const noSession = { auth: { persistSession: false, autoRefreshToken: false } } as const;

let publicClient: SupabaseClient | undefined;
let adminClient: SupabaseClient | undefined;

/** Read-only client (publishable key, RLS applies). Use from cached data functions only. */
export function supabasePublic(): SupabaseClient {
  if (!publicClient) {
    const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env.supabase();
    publicClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, noSession);
  }
  return publicClient;
}

/** Secret-key client, bypasses RLS. Only ingest, webhook and scripts use it. */
export function supabaseAdmin(): SupabaseClient {
  if (!adminClient) {
    const { SUPABASE_URL, SUPABASE_SECRET_KEY } = env.supabaseAdmin();
    adminClient = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, noSession);
  }
  return adminClient;
}
