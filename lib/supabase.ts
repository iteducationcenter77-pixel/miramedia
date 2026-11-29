import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// VSA project — shared with the Institute Manager. The publishable key is safe to ship:
// every table is protected by Row Level Security.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hqvnrwmiefnrkmmhxxyr.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_wxVLKKDSFMxmSTWVLsqmmQ_jXGWAIeh";

let browser: SupabaseClient | null = null;

/**
 * Browser client for MIRΛ Studio and MIRΛ Admin. Uses its own storage key so a MIRΛ sign-in
 * never touches the Institute Manager session on the same domain (and vice versa).
 */
export function supabaseBrowser() {
  if (!browser) {
    browser = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { storageKey: "mira-auth", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
    });
  }
  return browser;
}

/** Server-side client acting as the signed-in user (RLS applies). */
export function supabaseAsUser(accessToken: string) {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/** Server-side anonymous client (public reads only). */
export function supabaseAnon() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
