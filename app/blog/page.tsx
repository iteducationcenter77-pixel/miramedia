import type { Metadata } from "next";
import { BlogIndex } from "@/components/blog/BlogIndex";
import { getPosts } from "@/lib/blog.server";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog — digital marketing news, trends & insights",
  description:
    "The MIRΛ Journal: trending news, social media updates, incidents and practical marketing guides for businesses, schools and brands in Assam and across India.",
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
  openGraph: {
    title: "MIRΛ Journal — news, trends & insights",
    description: "Trending news, social media updates and practical marketing guides from MIRΛ.",
    url: "/blog",
    type: "website",
  },
};

export default async function BlogPage() {
  const posts = await getPosts();
  return <BlogIndex posts={posts} />;
}
