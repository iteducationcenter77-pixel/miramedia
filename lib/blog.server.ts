import "server-only";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase";
import type { BlogPost } from "./blog";

const LIST_FIELDS = "id,slug,title,excerpt,cover_url,cover_alt,category,tags,author,status,featured,seo_title,seo_description,published_at,created_at,updated_at";

async function query<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      next: { revalidate: 60, tags: ["blog"] },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Published posts, newest first (row-level security only returns published, already-due posts). */
export async function getPosts(limit = 200): Promise<BlogPost[]> {
  const rows = await query<BlogPost[]>(`mira_blog?select=${LIST_FIELDS},content&order=published_at.desc&limit=${limit}`);
  return rows ?? [];
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const rows = await query<BlogPost[]>(`mira_blog?select=*&slug=eq.${slug}&limit=1`);
  return rows?.[0] ?? null;
}
