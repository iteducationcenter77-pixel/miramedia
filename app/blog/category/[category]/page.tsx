import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndex } from "@/components/blog/BlogIndex";
import { categorySlug } from "@/lib/blog";
import { getPosts } from "@/lib/blog.server";

export const revalidate = 60;

type Props = { params: Promise<{ category: string }> };

async function resolve(slug: string) {
  const posts = await getPosts();
  const name = posts.map((p) => p.category).find((c) => categorySlug(c) === slug);
  return { posts, name };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const { name } = await resolve(category);
  if (!name) return { title: "Blog", robots: { index: false } };
  return {
    title: `${name} — MIRΛ Journal`,
    description: `${name} stories from MIRΛ: digital marketing, social media and business updates for brands in Assam and India.`,
    alternates: { canonical: `/blog/category/${category}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const { posts, name } = await resolve(category);
  if (!name) notFound();
  return <BlogIndex posts={posts} category={name} />;
}
