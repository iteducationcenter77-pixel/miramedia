import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Lambda } from "@/components/brand";
import { formatDate, readingMinutes, type BlogPost } from "@/lib/blog";

export function Cover({ post, eager = false }: { post: Pick<BlogPost, "cover_url" | "cover_alt" | "title" | "category">; eager?: boolean }) {
  if (post.cover_url)
    return (
      // The whole cover is always shown in a 16:9 frame. A cover of any other shape (such as a
      // 4:5 Instagram poster) sits uncropped on a soft blurred copy of itself.
      <span className="cover-frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cover-fill" src={post.cover_url} alt="" aria-hidden="true" loading={eager ? "eager" : "lazy"} decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="cover-img"
          src={post.cover_url}
          alt={post.cover_alt || post.title}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          {...(eager ? { fetchPriority: "high" as const } : {})}
        />
      </span>
    );
  return (
    <span className="cover-blank" aria-hidden="true">
      <Lambda weight={300} style={{ width: 46, height: 46 }} />
      <em>{post.category}</em>
    </span>
  );
}

export function PostCard({ post, big = false }: { post: BlogPost; big?: boolean }) {
  return (
    <article className={`post-card ${big ? "big" : ""}`}>
      <Link href={`/blog/${post.slug}`} className="post-card-link" aria-label={post.title}>
        <div className="post-cover">
          <Cover post={post} eager={big} />
        </div>
        <div className="post-card-body">
          <div className="post-meta">
            <span className="post-cat">{post.category}</span>
            <span>{formatDate(post.published_at)}</span>
            <span>{readingMinutes(post.content)} min read</span>
          </div>
          {big ? <h2>{post.title}</h2> : <h3>{post.title}</h3>}
          {post.excerpt && <p>{post.excerpt}</p>}
          <span className="post-more">
            Read story <ArrowUpRight size={15} />
          </span>
        </div>
      </Link>
    </article>
  );
}
