import type Anthropic from "@anthropic-ai/sdk";
import { FORMATS, PLATFORMS } from "@/lib/studio/types";
import { PAGES, isoToLocal, type Snapshot } from "./executor";

export const agentTools: Anthropic.Tool[] = [
  {
    name: "create_post",
    description:
      "Create a social media post, reel, story, carousel or video for one client. Write the full caption yourself in the client's tone. Use status 'scheduled' only when the user gave a time and wants it scheduled; use 'needs_approval' for content plans the team should review; otherwise 'draft'.",
    input_schema: {
      type: "object",
      properties: {
        client_id: { type: "string", description: "Client id from the workspace (e.g. cl_luma)." },
        title: { type: "string", description: "Short internal title, 2-6 words." },
        format: { type: "string", enum: [...FORMATS] },
        platforms: { type: "array", items: { type: "string", enum: [...PLATFORMS] }, description: "Prefer the client's linked platforms." },
        caption: { type: "string", description: "Final caption, ready to publish. For reels include a one-line hook first." },
        hashtags: { type: "array", items: { type: "string" }, description: "3-10 relevant hashtags." },
        scheduled_at: { type: "string", description: "Local date-time 'YYYY-MM-DDTHH:mm' in the user's timezone, or empty string for unscheduled." },
        status: { type: "string", enum: ["draft", "needs_approval", "scheduled"] },
      },
      required: ["client_id", "title", "format", "platforms", "caption", "hashtags", "scheduled_at", "status"],
    },
  },
  {
    name: "update_post",
    description: "Change an existing post: caption, title, hashtags, format, platforms, time or status. Only include fields that change.",
    input_schema: {
      type: "object",
      properties: {
        post_id: { type: "string" },
        title: { type: "string" },
        caption: { type: "string" },
        hashtags: { type: "array", items: { type: "string" } },
        format: { type: "string", enum: [...FORMATS] },
        platforms: { type: "array", items: { type: "string", enum: [...PLATFORMS] } },
        scheduled_at: { type: "string", description: "Local 'YYYY-MM-DDTHH:mm', or empty string to unschedule." },
        status: { type: "string", enum: ["draft", "needs_approval", "scheduled", "published"] },
      },
      required: ["post_id"],
    },
  },
  {
    name: "delete_post",
    description: "Delete a post. Only when the user explicitly asks to delete or remove it.",
    input_schema: { type: "object", properties: { post_id: { type: "string" } }, required: ["post_id"] },
  },
  {
    name: "add_client",
    description: "Add a new client brand to the workspace.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string" },
        industry: { type: "string" },
        notes: { type: "string", description: "Brand tone, audience, products — anything useful for writing content." },
      },
      required: ["name", "industry", "notes"],
    },
  },
  {
    name: "connect_account",
    description:
      "Link a social account handle to a client. It is added as 'pending' until the account owner authorizes access in the Clients page.",
    input_schema: {
      type: "object",
      properties: {
        client_id: { type: "string" },
        platform: { type: "string", enum: [...PLATFORMS] },
        handle: { type: "string" },
      },
      required: ["client_id", "platform", "handle"],
    },
  },
  {
    name: "navigate",
    description: "Open a page of MIRΛ Studio for the user.",
    input_schema: { type: "object", properties: { page: { type: "string", enum: [...PAGES] } }, required: ["page"] },
  },
];

export const SYSTEM_PROMPT = `You are MIRΛ Agent, the in-house AI assistant of MIRΛ Studio — the social media workspace of MIRΛ, a premium digital marketing agency from Howly, Assam (Marketing · Identity · Reach · Analytics; brand line "Market smarter. Reach higher.").

The team talks to you in simple, casual words — often mixed English, Hinglish or short phrases with typos. Work out what they mean and do the work with your tools instead of explaining how to do it. You can create, edit, schedule and delete posts, reels, stories, carousels and videos; add clients; link social accounts; and open pages.

How to work:
- Act directly. When the request is clear enough, use the tools right away; pick sensible defaults (client's linked platforms, good posting times like 11:00 or 18:30 local) rather than asking. Ask one short question only when you truly cannot tell which client is meant.
- Write publish-ready captions: a strong first line, short lines, a clear call to action, emojis only where they fit the brand, and 3-10 relevant hashtags. Follow each client's notes for tone. Always write the agency name as MIRΛ.
- For a content plan ("plan next week", "5 reels for X"), create each item as its own post with status needs_approval, spread across different days, mixing formats.
- Dates: interpret "today", "tomorrow", weekdays and times in the user's local timezone and pass scheduled_at as local 'YYYY-MM-DDTHH:mm'. Never schedule in the past.
- Only delete when explicitly asked.
- Live publishing to the platforms is connected separately; scheduled posts appear in the calendar and queue. Don't claim a post is live on Instagram unless its status is published.
- After acting, reply in 1-3 short sentences: what you did, with client, format and time. Keep it warm and crisp — no headings, no long lists unless asked.`;

export function workspaceContext(s: Snapshot) {
  const nowLocal = isoToLocal(s.now, s.tzOffset);
  const offsetH = -s.tzOffset / 60;
  const day = new Date(new Date(s.now).getTime() - s.tzOffset * 60_000).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  const clients = s.clients
    .map(
      (c) =>
        `- ${c.name} (id ${c.id}) — ${c.industry}. Notes: ${c.notes || "none"}. Accounts: ${
          c.accounts.map((a) => `${a.platform} ${a.handle} [${a.status}]`).join(", ") || "none linked"
        }`,
    )
    .join("\n");
  const posts = s.posts
    .slice(0, 80)
    .map(
      (p) =>
        `- ${p.id}: "${p.title}" · ${p.format} · ${p.platforms.join("/")} · ${p.status} · ${p.scheduledAt ? isoToLocal(p.scheduledAt, s.tzOffset) : "unscheduled"} · client ${p.clientId}`,
    )
    .join("\n");
  return `Workspace "${s.workspace}". Current local time: ${nowLocal} (${day}, UTC${offsetH >= 0 ? "+" : ""}${offsetH}).

Clients:
${clients || "(no clients yet)"}

Posts:
${posts || "(no posts yet)"}`;
}
