/** MIRΛ blog — shared types and helpers (used by the public site and MIRΛ Admin). */

export const BLOG_CATEGORIES = ["News", "Trending", "Incident", "Guide", "Case study", "Updates"] as const;

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  cover_alt: string;
  category: string;
  tags: string[];
  author: string;
  status: "draft" | "published";
  featured: boolean;
  seo_title: string;
  seo_description: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export const SITE_URL = "https://miramedia.vercel.app";

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
}

export function plainText(md: string) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(md: string) {
  const words = plainText(md).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** The description used for search results when no SEO description was written. */
export function postDescription(p: Pick<BlogPost, "seo_description" | "excerpt" | "content">) {
  const d = p.seo_description || p.excerpt || plainText(p.content);
  return d.length > 160 ? `${d.slice(0, 157).trimEnd()}…` : d;
}

export function formatDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

export function categorySlug(c: string) {
  return slugify(c);
}
