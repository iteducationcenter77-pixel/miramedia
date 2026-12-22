import type { ReactNode } from "react";
import { slugify } from "@/lib/blog";
import { SlideCarousel, type Slide } from "./SlideCarousel";
import "./markdown.css";

/*
 * A small, safe Markdown renderer for MIRΛ blog posts. It builds React elements (never raw HTML),
 * so nothing typed into a post can inject scripts. Supported:
 *   ## Heading / ### Sub-heading, paragraphs, **bold**, *italic*, `code`, [link](https://…),
 *   - lists, 1. numbered lists, > quotes, --- dividers, ```code blocks```,
 *   ![alt text](https://image-url "caption") and a YouTube link on its own line (embedded).
 *   Two or more images on consecutive lines become a swipeable carousel; each caption is that slide's description.
 */

const SAFE_URL = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;
const IMG_URL = /^https?:\/\//i;
const IMG_LINE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;

function youTubeId(line: string) {
  const m = line.trim().match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})\S*$/i);
  return m ? m[1] : null;
}

function inline(text: string, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|__([^_]+)__|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[2] || m[3]) out.push(<strong key={k}>{inline(m[2] || m[3], k)}</strong>);
    else if (m[4] || m[5]) out.push(<em key={k}>{inline(m[4] || m[5], k)}</em>);
    else if (m[6]) out.push(<code key={k}>{m[6]}</code>);
    else if (m[7]) {
      const href = m[8];
      if (!SAFE_URL.test(href)) out.push(m[7]);
      else {
        const external = /^https?:\/\//i.test(href) && !href.startsWith("https://miramedia.vercel.app");
        out.push(
          <a key={k} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {inline(m[7], k)}
          </a>,
        );
      }
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** Headings (## and ###) for a table of contents. */
export function headingsOf(md: string): Heading[] {
  const seen = new Map<string, number>();
  const list: Heading[] = [];
  let inCode = false;
  for (const raw of md.split(/\r?\n/)) {
    if (raw.trim().startsWith("```")) inCode = !inCode;
    if (inCode) continue;
    const m = raw.match(/^(#{1,3})\s+(.+?)\s*#*$/);
    if (!m) continue;
    const text = m[2].replace(/[*_`]/g, "");
    let id = slugify(text) || "section";
    const c = seen.get(id) ?? 0;
    seen.set(id, c + 1);
    if (c) id = `${id}-${c + 1}`;
    list.push({ id, text, level: m[1].length >= 3 ? 3 : 2 });
  }
  return list;
}

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  const heads = headingsOf(source);
  let h = 0;
  let i = 0;
  let key = 0;

  const isBlockStart = (l: string) =>
    /^(#{1,4}\s|>\s?|[-*+]\s|\d+[.)]\s|```|---+\s*$|\*\*\*+\s*$|!\[)/.test(l.trim()) || !!youTubeId(l);

  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    const k = `b${key++}`;

    if (!t) {
      i++;
      continue;
    }

    // Code block
    if (t.startsWith("```")) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) body.push(lines[i++]);
      i++;
      blocks.push(
        <pre key={k}>
          <code>{body.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Headings: "#" and "##" both become <h2> (the page title is the only <h1>).
    const hm = t.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (hm) {
      const level = hm[1].length;
      if (level <= 3) {
        const id = heads[h++]?.id;
        blocks.push(
          level <= 2 ? (
            <h2 key={k} id={id}>
              {inline(hm[2], k)}
            </h2>
          ) : (
            <h3 key={k} id={id}>
              {inline(hm[2], k)}
            </h3>
          ),
        );
      } else blocks.push(<h4 key={k}>{inline(hm[2], k)}</h4>);
      i++;
      continue;
    }

    if (/^(---+|\*\*\*+)$/.test(t)) {
      blocks.push(<hr key={k} />);
      i++;
      continue;
    }

    const yt = youTubeId(t);
    if (yt) {
      blocks.push(
        <div key={k} className="md-video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${yt}`}
            title="YouTube video"
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>,
      );
      i++;
      continue;
    }

    const im = t.match(IMG_LINE);
    if (im) {
      const slides: Slide[] = [];
      let j = i;
      for (; j < lines.length; j++) {
        const sm = lines[j].trim().match(IMG_LINE);
        if (!sm) break;
        if (IMG_URL.test(sm[2])) slides.push({ src: sm[2], alt: sm[1], caption: sm[3] });
      }
      if (slides.length > 1) {
        blocks.push(<SlideCarousel key={k} slides={slides} />);
        i = j;
        continue;
      }
      if (IMG_URL.test(im[2]))
        blocks.push(
          <figure key={k}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im[2]} alt={im[1]} loading="lazy" decoding="async" />
            {(im[3] || im[1]) && <figcaption>{im[3] || im[1]}</figcaption>}
          </figure>,
        );
      i++;
      continue;
    }

    if (/^>\s?/.test(t)) {
      const body: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) body.push(lines[i++].trim().replace(/^>\s?/, ""));
      blocks.push(
        <blockquote key={k}>
          {body
            .join("\n")
            .split(/\n{2,}/)
            .map((p, n) => (
              <p key={n}>{inline(p.replace(/\n/g, " "), `${k}-${n}`)}</p>
            ))}
        </blockquote>,
      );
      continue;
    }

    if (/^[-*+]\s/.test(t) || /^\d+[.)]\s/.test(t)) {
      const ordered = /^\d/.test(t);
      const items: string[] = [];
      const itemRe = ordered ? /^\d+[.)]\s+/ : /^[-*+]\s+/;
      while (i < lines.length) {
        const l = lines[i].trim();
        if (itemRe.test(l)) items.push(l.replace(itemRe, ""));
        else if (l && !isBlockStart(l) && items.length && /^\s{2,}/.test(lines[i])) items[items.length - 1] += ` ${l}`;
        else break;
        i++;
      }
      const lis = items.map((it, n) => <li key={n}>{inline(it, `${k}-${n}`)}</li>);
      blocks.push(ordered ? <ol key={k}>{lis}</ol> : <ul key={k}>{lis}</ul>);
      continue;
    }

    // Paragraph: consecutive plain lines.
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && (para.length === 0 || !isBlockStart(lines[i]))) para.push(lines[i++].trim());
    blocks.push(<p key={k}>{inline(para.join(" "), k)}</p>);
  }

  return <div className="md">{blocks}</div>;
}
