import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Markdown, headingsOf } from "@/components/blog/Markdown";
import { Cover, PostCard } from "@/components/blog/PostCard";
import { ShareBar } from "@/components/blog/Share";
import { categorySlug, formatDate, postDescription, readingMinutes, SITE_URL } from "@/lib/blog";
import { getPost, getPosts } from "@/lib/blog.server";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

const NEWSY = new Set(["News", "Trending", "Incident", "Updates"]);

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return { title: "Story not found", robots: { index: false } };
  const description = postDescription(p);
  const title = p.seo_title || p.title;
  return {
    title: { absolute: `${title} · MIRΛ` },
    description,
    keywords: p.tags,
    authors: [{ name: p.author }],
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: {
      type: "article",
      url: `/blog/${p.slug}`,
      title,
      description,
      siteName: "MIRΛ",
      locale: "en_IN",
      publishedTime: p.published_at ?? undefined,
      modifiedTime: p.updated_at,
      authors: [p.author],
      section: p.category,
      tags: p.tags,
      ...(p.cover_url ? { images: [{ url: p.cover_url, alt: p.cover_alt || p.title }] } : {}),
    },
    twitter: {
      card: p.cover_url ? "summary_large_image" : "summary",
      title,
      description,
      ...(p.cover_url ? { images: [p.cover_url] } : {}),
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const [post, all] = await Promise.all([getPost(slug), getPosts()]);
  if (!post) notFound();

  const url = `${SITE_URL}/blog/${post.slug}`;
  const toc = headingsOf(post.content);
  const others = all.filter((p) => p.id !== post.id);
  const tagSet = new Set(post.tags);
  const related = [...others]
    .sort((a, b) => {
      const score = (x: typeof a) => (x.category === post.category ? 2 : 0) + x.tags.filter((t) => tagSet.has(t)).length;
      return score(b) - score(a);
    })
    .slice(0, 3);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": NEWSY.has(post.category) ? "NewsArticle" : "BlogPosting",
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      headline: post.title.slice(0, 110),
      description: postDescription(post),
      ...(post.cover_url ? { image: [post.cover_url] } : {}),
      datePublished: post.published_at,
      dateModified: post.updated_at,
      articleSection: post.category,
      keywords: post.tags.join(", "),
      inLanguage: "en-IN",
      author: { "@type": "Organization", name: post.author, url: SITE_URL },
      publisher: {
        "@type": "Organization",
        name: "MIRΛ Digital Marketing Agency",
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/app-icon-1024.png` },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: post.category, item: `${SITE_URL}/blog/category/${categorySlug(post.category)}` },
        { "@type": "ListItem", position: 4, name: post.title, item: url },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="article">
        <header className="article-head container">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/blog">Blog</Link>
            <span>/</span>
            <Link href={`/blog/category/${categorySlug(post.category)}`}>{post.category}</Link>
          </nav>
          <Link href={`/blog/category/${categorySlug(post.category)}`} className="post-cat">
            {post.category}
          </Link>
          <h1>{post.title}</h1>
          {post.excerpt && <p className="article-lead">{post.excerpt}</p>}
          <div className="article-meta">
            <span className="by">
              <b>{post.author}</b>
            </span>
            <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
            <span>{readingMinutes(post.content)} min read</span>
            {post.updated_at && post.published_at && new Date(post.updated_at).getTime() - new Date(post.published_at).getTime() > 86400000 && (
              <span>Updated {formatDate(post.updated_at)}</span>
            )}
          </div>
        </header>

        <div className="article-cover container">
          <Cover post={post} eager />
        </div>

        <div className={`article-grid container ${toc.length >= 2 ? "" : "no-toc"}`}>
          <div className="article-body">
            <Markdown source={post.content} />

            {post.tags.length > 0 && (
              <ul className="tag-list" aria-label="Tags">
                {post.tags.map((t) => (
                  <li key={t}>#{t}</li>
                ))}
              </ul>
            )}
            <div className="article-share">
              <span>Share this story</span>
              <ShareBar url={url} title={post.title} />
            </div>
          </div>

          {toc.length >= 2 && (
            <aside className="article-aside">
              <div className="toc">
                <h2>In this story</h2>
                <ol>
                  {toc.map((t) => (
                    <li key={t.id} className={t.level === 3 ? "sub" : ""}>
                      <a href={`#${t.id}`}>{t.text}</a>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="aside-cta">
                <p>Need help with your brand&rsquo;s social media?</p>
                <Link href="/#contact" className="btn btn-dark btn-sm">
                  Talk to MIRΛ <ArrowUpRight size={14} />
                </Link>
              </div>
            </aside>
          )}
        </div>
      </article>

      {related.length > 0 && (
        <section className="container related">
          <div className="related-head">
            <h2>More from the Journal</h2>
            <Link href="/blog">
              <ArrowLeft size={15} /> All stories
            </Link>
          </div>
          <div className="post-grid">
            {related.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      <section className="container">
        <div className="blog-cta">
          <div>
            <p className="eyebrow light">Work with MIRΛ</p>
            <h2>Market smarter. Reach higher.</h2>
          </div>
          <Link href="/#contact" className="btn btn-ivory btn-lg">
            Start a project <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
