"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bold,
  CheckCircle2,
  Circle,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  PenLine,
  Plus,
  Quote,
  Search,
  Star,
  Trash2,
  Upload,
  SquarePlay,
} from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { BLOG_CATEGORIES, formatDate, plainText, postDescription, readingMinutes, slugify, SITE_URL, type BlogPost } from "@/lib/blog";
import { Markdown, headingsOf } from "@/components/blog/Markdown";
import { useDialogs } from "@/components/ui/dialogs";

type Draft = Omit<BlogPost, "id" | "created_at" | "updated_at"> & { id?: string; created_at?: string; updated_at?: string };

const EMPTY: Draft = {
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  cover_url: null,
  cover_alt: "",
  category: "News",
  tags: [],
  author: "MIRΛ Team",
  status: "draft",
  featured: false,
  seo_title: "",
  seo_description: "",
  published_at: null,
};

type Filter = "all" | "published" | "scheduled" | "draft";

function stateOf(p: Pick<BlogPost, "status" | "published_at">): Exclude<Filter, "all"> {
  if (p.status === "draft") return "draft";
  return p.published_at && new Date(p.published_at).getTime() > Date.now() ? "scheduled" : "published";
}
const STATE_LABEL = { published: "Published", scheduled: "Scheduled", draft: "Draft" };
const STATE_CLASS = { published: "approved", scheduled: "paused", draft: "pending" };

/** Local "YYYY-MM-DDTHH:mm" for <input type="datetime-local">. */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Resize to at most 1800px wide and convert to WebP so pages stay fast (a Google ranking factor). */
async function prepareImage(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / bmp.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Couldn’t read the image"))), "image/webp", 0.86));
}

async function uploadBlogImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image (JPG, PNG, WebP or GIF).");
  const blob = await prepareImage(file);
  const ext = blob.type === "image/gif" ? "gif" : "webp";
  const now = new Date();
  const path = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
  const sb = supabaseAdmin();
  const { error } = await sb.storage.from("mira-blog").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return sb.storage.from("mira-blog").getPublicUrl(path).data.publicUrl;
}

async function revalidateSite() {
  const { data } = await supabaseAdmin().auth.getSession();
  await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } }).catch(() => {});
}

/* ───────────── List ───────────── */

export function BlogAdmin() {
  const { confirm, toast } = useDialogs();
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Draft | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabaseAdmin().from("mira_blog").select("*").order("created_at", { ascending: false });
    if (error) toast(error.message, "err");
    setPosts((data as BlogPost[]) ?? []);
  }, [toast]);
  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { all: 0, published: 0, scheduled: 0, draft: 0 };
    (posts ?? []).forEach((p) => {
      c.all++;
      c[stateOf(p)]++;
    });
    return c;
  }, [posts]);

  const shown = (posts ?? []).filter(
    (p) => (filter === "all" || stateOf(p) === filter) && (!q || `${p.title} ${p.category} ${p.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())),
  );

  async function remove(p: BlogPost) {
    if (!(await confirm({ title: `Delete “${p.title}”?`, body: "The story is removed from the website and its link stops working. This can’t be undone.", confirmLabel: "Delete", danger: true })))
      return;
    const { error } = await supabaseAdmin().from("mira_blog").delete().eq("id", p.id);
    if (error) return toast(error.message, "err");
    toast("Story deleted");
    setPosts((ps) => (ps ?? []).filter((x) => x.id !== p.id));
    revalidateSite();
  }

  if (editing)
    return (
      <Editor
        initial={editing}
        taken={(posts ?? []).filter((p) => p.id !== editing.id).map((p) => p.slug)}
        onClose={() => setEditing(null)}
        onSaved={(p) => {
          setPosts((ps) => [p, ...(ps ?? []).filter((x) => x.id !== p.id)]);
          setEditing(p);
        }}
      />
    );

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">miramedia.vercel.app/blog</p>
          <h1>Blog</h1>
        </div>
        <div className="page-actions">
          <a className="btn-s" href="/blog" target="_blank" rel="noopener">
            View blog <ArrowUpRight size={14} />
          </a>
          <button className="btn-s dark" onClick={() => setEditing({ ...EMPTY })}>
            <Plus size={15} /> New story
          </button>
        </div>
      </div>

      <div className="blog-toolbar">
        <div className="seg">
          {(["all", "published", "scheduled", "draft"] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : STATE_LABEL[f]} <em>{counts[f]}</em>
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stories" />
        </label>
      </div>

      {!posts ? (
        <p className="muted">
          <Loader2 size={14} className="spin" /> Loading…
        </p>
      ) : shown.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <PenLine size={22} />
          </span>
          <h4>{posts.length ? "Nothing matches" : "Write your first story"}</h4>
          <p>Trending news, incidents, updates and guides bring people to the website from Google. Aim for one or two stories a week.</p>
          {!posts.length && (
            <button className="btn-s dark" onClick={() => setEditing({ ...EMPTY })}>
              <Plus size={15} /> New story
            </button>
          )}
        </div>
      ) : (
        <section className="card blog-rows">
          {shown.map((p) => {
            const st = stateOf(p);
            return (
              <div className="blog-row" key={p.id}>
                <button className="blog-row-main" onClick={() => setEditing(p)}>
                  <span className="blog-thumb">{p.cover_url ? <img src={p.cover_url} alt="" /> : <PenLine size={16} />}</span>
                  <span className="blog-row-txt">
                    <strong>
                      {p.featured && <Star size={13} className="feat" />} {p.title}
                    </strong>
                    <small>
                      {p.category} · {st === "draft" ? `edited ${formatDate(p.updated_at)}` : formatDate(p.published_at)} · {readingMinutes(p.content)} min read
                    </small>
                  </span>
                </button>
                <span className={`st-chip ${STATE_CLASS[st]}`}>{STATE_LABEL[st]}</span>
                <div className="st-actions">
                  {st === "published" && (
                    <a className="icon-btn" href={`/blog/${p.slug}`} target="_blank" rel="noopener" aria-label="View on website">
                      <Eye size={15} />
                    </a>
                  )}
                  <button className="icon-btn" onClick={() => setEditing(p)} aria-label="Edit">
                    <PenLine size={15} />
                  </button>
                  <button className="icon-btn" onClick={() => remove(p)} aria-label="Delete">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}

/* ───────────── Editor ───────────── */

function Editor({ initial, taken, onClose, onSaved }: { initial: Draft; taken: string[]; onClose: () => void; onSaved: (p: BlogPost) => void }) {
  const { confirm, prompt, toast } = useDialogs();
  const [d, setD] = useState<Draft>(initial);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [tagText, setTagText] = useState(initial.tags.join(", "));
  const [when, setWhen] = useState(toLocalInput(initial.published_at));
  const [view, setView] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const inlineInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setDirty(true);
  };

  useEffect(() => {
    if (!slugTouched) setD((x) => ({ ...x, slug: slugify(x.title) }));
  }, [d.title, slugTouched]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const words = plainText(d.content).split(" ").filter(Boolean).length;
  const heads = headingsOf(d.content);
  const seoTitle = d.seo_title || d.title;
  const seoDesc = postDescription(d);
  const slugTaken = taken.includes(d.slug);

  const checks = [
    { ok: seoTitle.length >= 25 && seoTitle.length <= 65, text: `Title for Google is 25–65 characters (now ${seoTitle.length})` },
    { ok: seoDesc.length >= 70 && seoDesc.length <= 160, text: `Description is 70–160 characters (now ${seoDesc.length})` },
    { ok: words >= 300, text: `At least 300 words (now ${words})` },
    { ok: heads.length >= 2, text: "Two or more headings (## Heading)" },
    { ok: !!d.cover_url, text: "Has a cover image" },
    { ok: !d.cover_url || d.cover_alt.trim().length >= 5, text: "Cover image has a description (alt text)" },
    { ok: d.tags.length >= 2, text: "Two or more tags / keywords" },
    { ok: /\]\((\/|https:\/\/miramedia)/.test(d.content), text: "Links to another MIRΛ page or story" },
  ];
  const score = checks.filter((c) => c.ok).length;

  /* Toolbar helpers */
  function wrap(before: string, after = before, placeholder = "text") {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    set("content", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  }
  function linePrefix(prefix: string) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const start = value.lastIndexOf("\n", s - 1) + 1;
    const block = value.slice(start, e);
    const lines = block.split("\n").map((l, i) => (prefix === "1. " ? `${i + 1}. ` : prefix) + l.replace(/^(#{1,4}\s|>\s|[-*]\s|\d+\.\s)/, ""));
    const next = value.slice(0, start) + lines.join("\n") + value.slice(e);
    set("content", next);
    requestAnimationFrame(() => el.focus());
  }
  function insertBlock(text: string) {
    const el = area.current;
    const value = d.content;
    const at = el ? el.selectionEnd : value.length;
    const pre = value.slice(0, at);
    const glue = pre && !pre.endsWith("\n\n") ? (pre.endsWith("\n") ? "\n" : "\n\n") : "";
    set("content", `${pre}${glue}${text}\n\n${value.slice(at).replace(/^\n+/, "")}`);
  }
  async function addLink() {
    const url = await prompt({ title: "Add a link", label: "Web address", placeholder: "https://… or /blog/another-story", confirmLabel: "Add link" });
    if (url) wrap("[", `](${url.trim()})`, "link text");
  }
  async function addVideo() {
    const url = await prompt({ title: "Embed a YouTube video", label: "YouTube link", placeholder: "https://www.youtube.com/watch?v=…", confirmLabel: "Embed" });
    if (url) insertBlock(url.trim());
  }

  async function onCover(file?: File) {
    if (!file) return;
    setBusy("cover");
    try {
      const url = await uploadBlogImage(file);
      set("cover_url", url);
      if (!d.cover_alt) set("cover_alt", d.title);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(null);
    }
  }
  async function onInlineImage(file?: File) {
    if (!file) return;
    setBusy("img");
    try {
      const url = await uploadBlogImage(file);
      const alt = (await prompt({ title: "Describe the image", body: "Helps Google and people using screen readers.", label: "Image description", placeholder: "e.g. Students at the annual science fair", confirmLabel: "Insert" })) ?? "";
      insertBlock(`![${alt.replace(/[\[\]]/g, "")}](${url})`);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(null);
    }
  }

  async function save(mode: "draft" | "publish") {
    if (!d.title.trim()) return toast("Give the story a title first.", "err");
    if (!d.slug) return toast("Add a web address (URL) for the story.", "err");
    if (slugTaken) return toast("Another story already uses this web address. Change the URL.", "err");
    if (mode === "publish" && !d.content.trim()) return toast("Write the story before publishing.", "err");
    setBusy(mode);
    const publishAt = when ? new Date(when).toISOString() : mode === "publish" ? (d.published_at ?? new Date().toISOString()) : d.published_at;
    const row = {
      slug: d.slug,
      title: d.title.trim(),
      excerpt: d.excerpt.trim(),
      content: d.content,
      cover_url: d.cover_url,
      cover_alt: d.cover_alt.trim(),
      category: d.category,
      tags: d.tags,
      author: d.author.trim() || "MIRΛ Team",
      status: mode === "publish" ? "published" : "draft",
      featured: d.featured,
      seo_title: d.seo_title.trim(),
      seo_description: d.seo_description.trim(),
      published_at: publishAt,
    };
    const sb = supabaseAdmin();
    const res = d.id ? await sb.from("mira_blog").update(row).eq("id", d.id).select().single() : await sb.from("mira_blog").insert(row).select().single();
    setBusy(null);
    if (res.error) return toast(res.error.code === "23505" ? "Another story already uses this web address." : res.error.message, "err");
    const saved = res.data as BlogPost;
    setD(saved);
    setWhen(toLocalInput(saved.published_at));
    setDirty(false);
    setSlugTouched(true);
    onSaved(saved);
    await revalidateSite();
    const st = stateOf(saved);
    toast(st === "draft" ? "Draft saved" : st === "scheduled" ? `Scheduled for ${new Date(saved.published_at!).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : "Published — live on the website");
  }

  async function back() {
    if (dirty && !(await confirm({ title: "Leave without saving?", body: "Your latest changes to this story will be lost.", confirmLabel: "Leave", danger: true }))) return;
    onClose();
  }

  const st = d.id ? stateOf(d as BlogPost) : "draft";
  const live = st === "published";

  return (
    <div className="blog-editor">
      <div className="page-head">
        <div>
          <button className="link-btn back" onClick={back}>
            <ArrowLeft size={14} /> All stories
          </button>
          <h1>{d.id ? "Edit story" : "New story"}</h1>
        </div>
        <div className="page-actions">
          {d.id && <span className={`st-chip ${STATE_CLASS[st]}`}>{STATE_LABEL[st]}</span>}
          {live && (
            <a className="btn-s" href={`/blog/${d.slug}`} target="_blank" rel="noopener">
              View live <ArrowUpRight size={14} />
            </a>
          )}
          <button className="btn-s" onClick={() => save("draft")} disabled={!!busy}>
            {busy === "draft" && <Loader2 size={14} className="spin" />} {live ? "Unpublish" : "Save draft"}
          </button>
          <button className="btn-s dark" onClick={() => save("publish")} disabled={!!busy}>
            {busy === "publish" && <Loader2 size={14} className="spin" />} {live ? "Update" : when && new Date(when).getTime() > Date.now() ? "Schedule" : "Publish"}
          </button>
        </div>
      </div>

      <div className="be-grid">
        <div className="be-main">
          <section className="card pad-lg">
            <input className="be-title" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="Story headline" maxLength={200} />
            <textarea
              className="be-excerpt"
              rows={2}
              value={d.excerpt}
              onChange={(e) => set("excerpt", e.target.value)}
              placeholder="Short summary — one or two sentences shown under the headline and on the blog page"
              maxLength={400}
            />
          </section>

          <section className="card be-body">
            <div className="be-tools">
              <div className="seg slim">
                <button className={view === "write" ? "on" : ""} onClick={() => setView("write")}>
                  <PenLine size={13} /> Write
                </button>
                <button className={view === "preview" ? "on" : ""} onClick={() => setView("preview")}>
                  <Eye size={13} /> Preview
                </button>
              </div>
              {view === "write" && (
                <div className="be-fmt">
                  <button onClick={() => linePrefix("## ")} title="Heading" aria-label="Heading">
                    <Heading2 size={16} />
                  </button>
                  <button onClick={() => linePrefix("### ")} title="Sub-heading" aria-label="Sub-heading">
                    <Heading3 size={16} />
                  </button>
                  <button onClick={() => wrap("**")} title="Bold" aria-label="Bold">
                    <Bold size={16} />
                  </button>
                  <button onClick={() => wrap("*")} title="Italic" aria-label="Italic">
                    <Italic size={16} />
                  </button>
                  <button onClick={addLink} title="Link" aria-label="Link">
                    <Link2 size={16} />
                  </button>
                  <button onClick={() => linePrefix("- ")} title="Bullet list" aria-label="Bullet list">
                    <List size={16} />
                  </button>
                  <button onClick={() => linePrefix("1. ")} title="Numbered list" aria-label="Numbered list">
                    <ListOrdered size={16} />
                  </button>
                  <button onClick={() => linePrefix("> ")} title="Quote" aria-label="Quote">
                    <Quote size={16} />
                  </button>
                  <button onClick={() => inlineInput.current?.click()} title="Image" aria-label="Image" disabled={busy === "img"}>
                    {busy === "img" ? <Loader2 size={16} className="spin" /> : <ImagePlus size={16} />}
                  </button>
                  <button onClick={addVideo} title="YouTube video" aria-label="YouTube video">
                    <SquarePlay size={16} />
                  </button>
                  <input ref={inlineInput} type="file" accept="image/*" hidden onChange={(e) => (onInlineImage(e.target.files?.[0]), (e.target.value = ""))} />
                </div>
              )}
              <span className="be-count">
                {words} words · {readingMinutes(d.content)} min
              </span>
            </div>
            {view === "write" ? (
              <textarea
                ref={area}
                className="be-area"
                value={d.content}
                onChange={(e) => set("content", e.target.value)}
                placeholder={"Write the story here.\n\n## Use headings like this\n\nNormal paragraphs, **bold**, *italic*, [links](https://…), lists with - and quotes with >.\nPaste a YouTube link on its own line to embed the video."}
              />
            ) : (
              <div className="be-preview">
                <h1>{d.title || "Untitled story"}</h1>
                {d.excerpt && <p className="lead">{d.excerpt}</p>}
                {d.cover_url && <img className="cover" src={d.cover_url} alt={d.cover_alt} />}
                <Markdown source={d.content || "*Nothing written yet.*"} />
              </div>
            )}
          </section>
        </div>

        <aside className="be-side">
          <section className="card">
            <h3 className="be-h">Publishing</h3>
            <label className="lbl">Publish date &amp; time</label>
            <input className="inp" type="datetime-local" value={when} onChange={(e) => (setWhen(e.target.value), setDirty(true))} />
            <p className="hint">Leave empty to publish now. Pick a future time to schedule it — it goes live automatically.</p>
            <label className="check">
              <input type="checkbox" checked={d.featured} onChange={(e) => set("featured", e.target.checked)} /> Feature at the top of the blog
            </label>
          </section>

          <section className="card">
            <h3 className="be-h">Cover image</h3>
            {d.cover_url ? (
              <div className="be-cover">
                <img src={d.cover_url} alt={d.cover_alt} />
                <div>
                  <button className="btn-s sm" onClick={() => coverInput.current?.click()} disabled={busy === "cover"}>
                    Replace
                  </button>
                  <button className="btn-s sm" onClick={() => set("cover_url", null)}>
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button className="be-drop" onClick={() => coverInput.current?.click()} disabled={busy === "cover"}>
                {busy === "cover" ? <Loader2 size={20} className="spin" /> : <Upload size={20} />}
                <span>Upload a cover image</span>
                <small>Landscape 1200×675 works best</small>
              </button>
            )}
            <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => (onCover(e.target.files?.[0]), (e.target.value = ""))} />
            <label className="lbl">Image description (alt text)</label>
            <input className="inp" value={d.cover_alt} onChange={(e) => set("cover_alt", e.target.value)} placeholder="What the picture shows" />
          </section>

          <section className="card">
            <h3 className="be-h">Details</h3>
            <label className="lbl">Category</label>
            <select className="inp sel" value={d.category} onChange={(e) => set("category", e.target.value)}>
              {BLOG_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <label className="lbl">Tags / keywords</label>
            <input
              className="inp"
              value={tagText}
              onChange={(e) => {
                setTagText(e.target.value);
                set(
                  "tags",
                  [...new Set(e.target.value.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean))].slice(0, 12),
                );
              }}
              placeholder="instagram, assam, schools"
            />
            <p className="hint">Separate with commas. Use words people search for.</p>
            <label className="lbl">Author</label>
            <input className="inp" value={d.author} onChange={(e) => set("author", e.target.value)} />
          </section>

          <section className="card">
            <h3 className="be-h">Search engine (SEO)</h3>
            <div className="serp">
              <span className="serp-url">miramedia.vercel.app › blog › {d.slug || "…"}</span>
              <span className="serp-title">{seoTitle ? `${seoTitle} · MIRΛ` : "Story headline · MIRΛ"}</span>
              <span className="serp-desc">{seoDesc || "The summary people see under the link in Google."}</span>
            </div>
            <label className="lbl">Web address (URL)</label>
            <div className={`slug-inp ${slugTaken ? "bad" : ""}`}>
              <span>/blog/</span>
              <input
                value={d.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
                placeholder="story-url"
              />
            </div>
            {slugTaken && <p className="hint bad">Another story already uses this address.</p>}
            {live && d.id && initial.slug && d.slug !== initial.slug && <p className="hint bad">Changing the address of a live story breaks links already shared.</p>}
            <label className="lbl">
              Title for Google <em className="cnt">{d.seo_title.length}/65</em>
            </label>
            <input className="inp" value={d.seo_title} onChange={(e) => set("seo_title", e.target.value)} placeholder={d.title || "Uses the headline if empty"} maxLength={90} />
            <label className="lbl">
              Description for Google <em className="cnt">{d.seo_description.length}/160</em>
            </label>
            <textarea
              className="inp"
              rows={3}
              value={d.seo_description}
              onChange={(e) => set("seo_description", e.target.value)}
              placeholder="Uses the summary if empty"
              maxLength={200}
            />
          </section>

          <section className="card">
            <h3 className="be-h">
              SEO checklist <em className={`score ${score >= 7 ? "good" : score >= 5 ? "ok" : ""}`}>{score}/{checks.length}</em>
            </h3>
            <ul className="seo-checks">
              {checks.map((c) => (
                <li key={c.text} className={c.ok ? "ok" : ""}>
                  {c.ok ? <CheckCircle2 size={15} /> : <Circle size={15} />} {c.text}
                </li>
              ))}
            </ul>
            <p className="hint">
              Tip: link to a related story or to <code>/#contact</code>, and post the story link on MIRΛ&rsquo;s Instagram and Facebook — shares help it get found faster. Public link: {SITE_URL}/blog/{d.slug || "…"}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
