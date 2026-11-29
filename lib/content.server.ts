import "server-only";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase";
import { defaultContent, normalizeContent, type SiteContent } from "./site";

/** Website content edited in MIRΛ Admin. Cached for a minute; falls back to the defaults. */
export async function getSiteContent(): Promise<SiteContent> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/mira_site?key=eq.site&select=data`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      next: { revalidate: 60, tags: ["site-content"] },
    });
    if (!res.ok) return defaultContent;
    const rows = (await res.json()) as { data: unknown }[];
    return rows[0] ? normalizeContent(rows[0].data) : defaultContent;
  } catch {
    return defaultContent;
  }
}
