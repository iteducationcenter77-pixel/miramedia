/**
 * Offline MIRΛ Agent — understands simple commands without any API key.
 * Used automatically when ANTHROPIC_API_KEY is not configured.
 */
import type { Format, Platform } from "@/lib/studio/types";
import { platformMeta } from "@/lib/studio/meta";
import { Executor, type Snapshot } from "./executor";

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Local wall clock helpers (server runs in UTC; we work in the user's timezone). */
function localNow(s: Snapshot) {
  return new Date(new Date(s.now).getTime() - s.tzOffset * 60_000); // read with getUTC*
}
function localStr(d: Date, h: number, m: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(h)}:${pad(m)}`;
}
function addDays(d: Date, n: number) {
  const x = new Date(d.getTime());
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

function parseTime(t: string): { h: number; m: number } | null {
  const m = /\b(?:at\s*)?(\d{1,2})(?::|\.)?(\d{2})?\s*(am|pm|a\.m\.|p\.m\.)\b/.exec(t) ?? /\bat\s*(\d{1,2})(?::(\d{2}))?\b/.exec(t) ?? /\b(\d{1,2}):(\d{2})\b/.exec(t);
  if (m) {
    let h = +m[1];
    const min = m[2] ? +m[2] : 0;
    const ap = (m[3] ?? "").replace(/\./g, "");
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (!ap && h >= 1 && h <= 7) h += 12; // "at 6" → evening
    if (h < 24 && min < 60) return { h, m: min };
  }
  if (/\bmorning\b/.test(t)) return { h: 10, m: 0 };
  if (/\b(afternoon|noon|lunch)\b/.test(t)) return { h: 13, m: 0 };
  if (/\bevening\b/.test(t)) return { h: 18, m: 30 };
  if (/\b(night|tonight)\b/.test(t)) return { h: 20, m: 30 };
  return null;
}

function parseDate(t: string, s: Snapshot): Date | null {
  const now = localNow(s);
  if (/\bday after tomorrow\b|\bparso\b/.test(t)) return addDays(now, 2);
  if (/\b(tomorrow|tmrw|tmr|kal)\b/.test(t)) return addDays(now, 1);
  if (/\b(today|tonight|aaj)\b/.test(t)) return now;
  const wd = new RegExp(`\\b(next\\s+)?(${WEEKDAYS.join("|")}|mon|tue|wed|thu|fri|sat|sun)\\b`).exec(t);
  if (wd) {
    const idx = WEEKDAYS.findIndex((w) => w.startsWith(wd[2].slice(0, 3)));
    let diff = (idx - now.getUTCDay() + 7) % 7;
    if (diff === 0) diff = 7;
    if (wd[1] && diff < 7) diff += 0;
    return addDays(now, diff);
  }
  const dm = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(${MONTHS.join("|")})[a-z]*\\b`).exec(t);
  const md = new RegExp(`\\b(${MONTHS.join("|")})[a-z]*\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b`).exec(t);
  const hit = dm ? { d: +dm[1], mo: MONTHS.indexOf(dm[2]) } : md ? { d: +md[2], mo: MONTHS.indexOf(md[1]) } : null;
  if (hit) {
    const x = new Date(Date.UTC(now.getUTCFullYear(), hit.mo, hit.d));
    if (x.getTime() < now.getTime() - 86_400_000) x.setUTCFullYear(x.getUTCFullYear() + 1);
    return x;
  }
  const inDays = /\bin\s+(\d{1,2})\s+days?\b/.exec(t);
  if (inDays) return addDays(now, +inDays[1]);
  return null;
}

function detectFormat(t: string): Format {
  if (/\breels?\b/.test(t)) return "reel";
  if (/\bstor(y|ies)\b/.test(t)) return "story";
  if (/\bcarousel|slides?\b/.test(t)) return "carousel";
  if (/\b(video|youtube|short)\b/.test(t)) return "video";
  return "post";
}

function detectPlatforms(t: string): Platform[] {
  const out: Platform[] = [];
  if (/\b(instagram|insta|ig)\b/.test(t)) out.push("instagram");
  if (/\b(facebook|fb)\b/.test(t)) out.push("facebook");
  if (/\blinkedin\b/.test(t)) out.push("linkedin");
  if (/\b(youtube|yt)\b/.test(t)) out.push("youtube");
  if (/\bthreads\b/.test(t)) out.push("threads");
  if (/\b(twitter|x\.com)\b|\bon x\b/.test(t)) out.push("x");
  if (/\b(google business|gbp|google profile|gmb)\b/.test(t)) out.push("gbp");
  return out;
}

function findClient(t: string, s: Snapshot) {
  const sorted = [...s.clients].sort((a, b) => b.name.length - a.name.length);
  for (const c of sorted) {
    const name = c.name.toLowerCase().replace(/λ/g, "a");
    const text = t.replace(/λ/g, "a");
    if (text.includes(name)) return c;
    const first = name.split(/\s+/)[0];
    if (first.length >= 3 && new RegExp(`\\b${first.replace(/[^a-z0-9]/g, "")}\\b`).test(text)) return c;
  }
  return s.clients.length === 1 ? s.clients[0] : undefined;
}

function topicOf(raw: string) {
  const m = /\b(?:about|on the topic of|for the|regarding|on)\s+(.+?)(?:\s+(?:for|on|at|tomorrow|today|next|this|in)\b.*)?$/i.exec(raw);
  let topic = m ? m[1] : "";
  topic = topic.replace(/[.!?]+$/, "").trim();
  if (detectPlatforms(topic.toLowerCase()).length && topic.split(" ").length <= 2) topic = "";
  return topic;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function tagify(words: string[]) {
  return words
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter((w) => w.length > 2)
    .map((w) => `#${w.charAt(0).toUpperCase()}${w.slice(1)}`);
}

export function writeCaption(clientName: string, industry: string, topic: string, format: Format) {
  const t = topic || `what makes ${clientName} different`;
  const h = hash(t + format);
  const hooks = [
    `${cap(t)} — done the ${clientName} way.`,
    `Here’s something you need to know about ${t}.`,
    `${cap(t)}. Simple, honest and made for you.`,
    `Stop scrolling — ${t} just got better.`,
    `We get asked about ${t} every week. Here’s our answer.`,
  ];
  const bodies: Record<Format, string> = {
    reel: `Watch till the end 👀\nIn under 30 seconds we show you exactly why people choose ${clientName}.`,
    post: `At ${clientName}, every detail is chosen with care — because you deserve better than ordinary.`,
    story: `Quick question for you 👇\nTap to tell us what you think.`,
    carousel: `Swipe through ➡️\nWe’ve broken it down into simple steps you can use today.`,
    video: `In this video we walk you through it, step by step, so nothing is left unclear.`,
  };
  const ctas = [
    "📩 DM us to know more.",
    "📍 Visit us or send a message today.",
    "💬 Comment below and we’ll reply personally.",
    "🔖 Save this for later and share it with a friend.",
  ];
  const caption = `${hooks[h % hooks.length]}\n\n${bodies[format]}\n\n${ctas[h % ctas.length]}`;
  const hashtags = Array.from(
    new Set([
      ...tagify([clientName.replace(/\s+/g, "")]),
      ...tagify(t.split(/\s+/).slice(0, 3)),
      ...tagify(industry.split(/\s+/).slice(0, 2)),
      "#Assam",
      "#ExploreMore",
    ]),
  ).slice(0, 8);
  return { caption, hashtags, title: cap(t).slice(0, 48) };
}

const PLAN_TOPICS = [
  "behind the scenes",
  "our bestseller",
  "a quick tip for you",
  "customer favourite",
  "meet the team",
  "this week’s offer",
  "how it’s made",
];

export function runOffline(message: string, s: Snapshot): { reply: string; actions: Executor["actions"] } {
  const raw = message.trim();
  const t = raw.toLowerCase();
  const ex = new Executor(s);
  const tz = s.tzOffset;

  // Greetings / help
  if (/^(hi|hello|hey|namaste|yo|hii+)\b/.test(t) && t.length < 25) {
    return {
      reply:
        "Hi! Tell me what you need in simple words — for example “schedule a reel for Luma Skin tomorrow 6pm about our new serum”, “plan next week for MIRΛ Agency”, or “add client Green Bakery”.",
      actions: [],
    };
  }
  if (/\b(help|what can you do)\b/.test(t)) {
    return {
      reply:
        "I can create and schedule posts, reels, stories and carousels, plan a full week of content, add clients, link their social accounts, and open any page. Just say it the way you’d tell a teammate.",
      actions: [],
    };
  }

  // Add client
  const addC = /\b(?:add|new|create|onboard)\s+(?:a\s+)?(?:new\s+)?client\s+(?:called\s+|named\s+)?["“]?([^"”,.]+?)["”]?(?:\s*[,(-]\s*|\s+(?:a|an|who|which|in|from)\s+|$)(.*)$/i.exec(raw);
  if (addC) {
    const name = addC[1].trim().replace(/\s+(?:to|in)\s+(?:the\s+)?(?:studio|workspace)$/i, "");
    const rest = addC[2]?.trim() ?? "";
    const r = ex.run("add_client", { name: cap(name), industry: rest ? cap(rest.replace(/[)]/g, "")) : "Business", notes: "" });
    return { reply: r.ok ? `${r.summary}. Want me to link their Instagram or plan their first week?` : r.error, actions: ex.actions };
  }

  // Connect account
  if (/\b(connect|link|attach)\b/.test(t)) {
    const client = findClient(t, s);
    const platforms = detectPlatforms(t);
    const handle = /(@[\w.]+)/.exec(raw)?.[1];
    if (!client) return { reply: "Which client should I link the account to?", actions: [] };
    if (!platforms.length) return { reply: `Which platform for ${client.name} — Instagram, Facebook, LinkedIn or YouTube?`, actions: [] };
    for (const p of platforms) ex.run("connect_account", { client_id: client.id, platform: p, handle: handle ?? client.name });
    return {
      reply: `Linked ${platforms.map((p) => platformMeta[p].label).join(" & ")} to ${client.name}. It shows as pending until the account owner approves access on the Clients page.`,
      actions: ex.actions,
    };
  }

  // Navigation
  const nav = /\b(open|show|go to|take me to)\b.*\b(calendar|analytics|clients?|library|media|settings|posts?|queue|dashboard|compose|composer)\b/.exec(t);
  if (nav && !/\b(create|make|write|schedule|plan)\b/.test(t)) {
    const map: Record<string, string> = { client: "clients", clients: "clients", media: "library", library: "library", post: "posts", posts: "posts", queue: "posts", composer: "compose" };
    const page = map[nav[2]] ?? nav[2];
    ex.run("navigate", { page });
    return { reply: `Opening ${page}.`, actions: ex.actions };
  }

  // What's scheduled
  if (/\b(what'?s|what is|show|list)\b.*\b(scheduled|upcoming|planned|queue|this week)\b/.test(t)) {
    const client = /\bfor\b/.test(t) ? findClient(t, s) : undefined;
    const now = Date.now();
    const up = s.posts
      .filter((p) => p.scheduledAt && new Date(p.scheduledAt).getTime() > now && (!client || p.clientId === client.id))
      .sort((a, b) => +new Date(a.scheduledAt!) - +new Date(b.scheduledAt!))
      .slice(0, 6);
    if (!up.length) return { reply: `Nothing scheduled${client ? ` for ${client.name}` : ""} yet. Want me to plan the week?`, actions: [] };
    const lines = up.map((p) => {
      const c = s.clients.find((x) => x.id === p.clientId)?.name ?? "";
      const when = new Date(new Date(p.scheduledAt!).getTime() - tz * 60_000);
      const label = when.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "UTC" });
      return `• ${label} — ${c}: ${p.title} (${p.format})`;
    });
    return { reply: `Coming up:\n${lines.join("\n")}`, actions: [] };
  }

  // Plan content
  const plan = /\b(plan|content plan|calendar for|fill)\b/.test(t) || /\b(\d+|five|three|four|six|seven|ten)\s+(posts|reels|stories|carousels|ideas)\b/.test(t);
  if (plan) {
    const client = findClient(t, s);
    if (!client) return { reply: `Which client should I plan for? (${s.clients.map((c) => c.name).join(", ")})`, actions: [] };
    const words: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 };
    const nm = /\b(\d+|three|four|five|six|seven|ten)\s+(posts|reels|stories|carousels|ideas)\b/.exec(t);
    const count = Math.min(14, nm ? (words[nm[1]] ?? +nm[1]) : /\bmonth\b/.test(t) ? 12 : 5);
    const onlyFormat = nm && nm[2] !== "posts" && nm[2] !== "ideas" ? detectFormat(nm[2]) : null;
    const topic = topicOf(raw);
    const platforms = detectPlatforms(t);
    const start = /\bnext week\b/.test(t) ? addDays(localNow(s), ((8 - localNow(s).getUTCDay()) % 7) || 7) : addDays(localNow(s), 1);
    const span = /\bmonth\b/.test(t) ? 28 : 7;
    const rotation: Format[] = ["reel", "post", "carousel", "reel", "story", "post", "carousel"];
    for (let i = 0; i < count; i++) {
      const day = addDays(start, Math.floor((i * span) / count));
      const format = onlyFormat ?? rotation[i % rotation.length];
      const sub = topic ? `${topic} — ${PLAN_TOPICS[i % PLAN_TOPICS.length]}` : PLAN_TOPICS[i % PLAN_TOPICS.length];
      const c = writeCaption(client.name, client.industry, sub, format);
      ex.run("create_post", {
        client_id: client.id,
        title: c.title,
        format,
        platforms: platforms.length ? platforms : client.accounts.map((a) => a.platform).slice(0, 2),
        caption: c.caption,
        hashtags: c.hashtags,
        scheduled_at: localStr(day, i % 2 ? 11 : 18, i % 2 ? 0 : 30),
        status: "needs_approval",
      });
    }
    return {
      reply: `Planned ${count} pieces for ${client.name}, spread over the ${span === 7 ? "week" : "month"} and waiting for your approval in the calendar. Review, tweak captions, then approve to schedule.`,
      actions: ex.actions,
    };
  }

  // Bulk approve
  if (/\bapprove\b/.test(t)) {
    const client = findClient(t, s);
    const pending = s.posts.filter((p) => p.status === "needs_approval" && (!client || p.clientId === client.id));
    if (!pending.length) return { reply: "Nothing is waiting for approval right now.", actions: [] };
    for (const p of pending) ex.run("update_post", { post_id: p.id, status: p.scheduledAt ? "scheduled" : "draft" });
    return { reply: `Approved ${pending.length} item${pending.length > 1 ? "s" : ""}${client ? ` for ${client.name}` : ""} — they’re now scheduled.`, actions: ex.actions };
  }

  // Delete
  if (/\b(delete|remove|cancel)\b/.test(t)) {
    const match = s.posts.find((p) => t.includes(p.title.toLowerCase()));
    if (!match) return { reply: "Which post should I delete? Tell me its title.", actions: [] };
    ex.run("delete_post", { post_id: match.id });
    return { reply: `Deleted “${match.title}”.`, actions: ex.actions };
  }

  // Create / schedule a single post
  if (/\b(create|make|write|schedule|post|draft|prepare|banao|bana|reel|story|carousel)\b/.test(t)) {
    const client = findClient(t, s);
    if (!client) return { reply: `Which client is this for? (${s.clients.map((c) => c.name).join(", ") || "add a client first"})`, actions: [] };
    const format = detectFormat(t);
    const platforms = detectPlatforms(t);
    const date = parseDate(t, s);
    const time = parseTime(t);
    let when = "";
    if (date || time) {
      const d = date ?? localNow(s);
      const tm = time ?? { h: 18, m: 30 };
      when = localStr(d, tm.h, tm.m);
      if (new Date(when + ":00Z").getTime() < localNow(s).getTime()) when = localStr(addDays(d, 1), tm.h, tm.m);
    }
    const topic = topicOf(raw);
    const c = writeCaption(client.name, client.industry, topic, format);
    const r = ex.run("create_post", {
      client_id: client.id,
      title: c.title,
      format,
      platforms: platforms.length ? platforms : client.accounts.map((a) => a.platform).slice(0, 1),
      caption: c.caption,
      hashtags: c.hashtags,
      scheduled_at: when,
      status: when ? "scheduled" : "draft",
    });
    if (!r.ok) return { reply: r.error, actions: [] };
    const whenText = when
      ? new Date(when + ":00Z").toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "UTC" })
      : "";
    return {
      reply: when
        ? `Done — ${format} “${c.title}” for ${client.name} is scheduled for ${whenText}. Caption and hashtags are ready; add media from the composer anytime.`
        : `Drafted a ${format} “${c.title}” for ${client.name}. Tell me a time and I’ll schedule it, or open it in the composer to add media.`,
      actions: ex.actions,
    };
  }

  return {
    reply:
      "I didn’t quite catch that. Try something like “schedule a reel for Luma Skin tomorrow at 6pm about our serum”, “plan next week for Atelier North”, or “add client Green Bakery”.",
    actions: [],
  };
}
