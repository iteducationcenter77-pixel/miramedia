import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// VSA project — shared with the Institute Manager. The publishable key is safe to ship:
// every table is protected by Row Level Security.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hqvnrwmiefnrkmmhxxyr.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_wxVLKKDSFMxmSTWVLsqmmQ_jXGWAIeh";

let browser: SupabaseClient | null = null;
let admin: SupabaseClient | null = null;

/**
 * Browser client for MIRΛ Studio and the public website. Uses its own storage key so a MIRΛ sign-in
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

/**
 * Browser client for MIRΛ Admin only. Its own storage key keeps the company admin session
 * completely separate from MIRΛ Studio: signing in to /admin never signs anyone in to Studio.
 */
export function supabaseAdmin() {
  if (!admin) {
    admin = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { storageKey: "mira-admin-auth", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
    });
  }
  return admin;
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
