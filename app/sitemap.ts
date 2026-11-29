import type { MetadataRoute } from "next";
import { categorySlug, SITE_URL } from "@/lib/blog";
import { getPosts } from "@/lib/blog.server";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  const latest = posts[0]?.updated_at ? new Date(posts[0].updated_at) : new Date();
  const cats = [...new Set(posts.map((p) => p.category))];
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/blog`, lastModified: latest, changeFrequency: "daily", priority: 0.9 },
    ...cats.map((c) => ({ url: `${SITE_URL}/blog/category/${categorySlug(c)}`, lastModified: latest, changeFrequency: "daily" as const, priority: 0.6 })),
    ...posts.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      ...(p.cover_url ? { images: [p.cover_url] } : {}),
    })),
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/data-deletion`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
