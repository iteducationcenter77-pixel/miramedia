import Link from "next/link";
import { ArrowUpRight, Rss } from "lucide-react";
import { BLOG_CATEGORIES, categorySlug, SITE_URL, type BlogPost } from "@/lib/blog";
import { PostCard } from "./PostCard";

export function BlogIndex({ posts, category }: { posts: BlogPost[]; category?: string }) {
  const list = category ? posts.filter((p) => p.category === category) : posts;
  // Posts arrive newest first, and the newest one always takes the big card at the top.
  const latest = list[0];
  const rest = list.filter((p) => p !== latest);
  const used = new Set(posts.map((p) => p.category));
  const cats = [...BLOG_CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !(BLOG_CATEGORIES as readonly string[]).includes(c))];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: category ? `${category} — MIRΛ Journal` : "MIRΛ Journal",
    url: `${SITE_URL}/blog${category ? `/category/${categorySlug(category)}` : ""}`,
    publisher: { "@type": "Organization", name: "MIRΛ Digital Marketing Agency", url: SITE_URL, logo: `${SITE_URL}/brand/app-icon-1024.png` },
    blogPost: list.slice(0, 20).map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${SITE_URL}/blog/${p.slug}`,
      datePublished: p.published_at,
      dateModified: p.updated_at,
      ...(p.cover_url ? { image: p.cover_url } : {}),
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="blog-head container">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          {category ? (
            <>
              <Link href="/blog">Blog</Link>
              <span>/</span>
              <span aria-current="page">{category}</span>
            </>
          ) : (
            <span aria-current="page">Blog</span>
          )}
        </nav>
        <p className="eyebrow">MIRΛ Journal</p>
        <h1 className="blog-title">
          {category ? (
            <>
              <strong>{category}</strong>
            </>
          ) : (
            <>
              News, trends <strong>&amp; insights.</strong>
            </>
          )}
        </h1>
        <p className="blog-lead">
          What&rsquo;s happening in digital marketing, social media and Assam&rsquo;s business world — explained simply, with the moves that matter for your brand.
        </p>
        {cats.length > 0 && (
          <div className="cat-chips" role="list">
            <Link role="listitem" href="/blog" className={!category ? "on" : ""}>
              All
            </Link>
            {cats.map((c) => (
              <Link role="listitem" key={c} href={`/blog/category/${categorySlug(c)}`} className={category === c ? "on" : ""}>
                {c}
              </Link>
            ))}
            <a href="/blog/rss.xml" className="rss" aria-label="RSS feed">
              <Rss size={14} />
            </a>
          </div>
        )}
      </header>

      <section className="container blog-list">
        {list.length === 0 ? (
          <div className="blog-empty">
            <h2>Stories are on the way.</h2>
            <p>Our first articles are being written. Follow us on Instagram for daily updates in the meantime.</p>
            <Link href="/" className="btn btn-dark">
              Back to home
            </Link>
          </div>
        ) : (
          <>
            {latest && <PostCard post={latest} big />}
            {rest.length > 0 && (
              <div className="post-grid">
                {rest.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <section className="container">
        <div className="blog-cta">
          <div>
            <p className="eyebrow light">Work with MIRΛ</p>
            <h2>Turn today&rsquo;s trends into tomorrow&rsquo;s customers.</h2>
          </div>
          <Link href="/#contact" className="btn btn-ivory btn-lg">
            Start a project <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
