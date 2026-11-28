import { FORMATS, PLATFORMS, type Format, type Platform, type PostStatus, type StudioAction } from "@/lib/studio/types";
import { clientColors, uid } from "@/lib/studio/meta";

/** Compact view of the workspace the browser sends with each agent request. */
export interface Snapshot {
  now: string;
  tzOffset: number; // Date.getTimezoneOffset() of the user (IST = -330)
  workspace: string;
  clients: {
    id: string;
    name: string;
    industry: string;
    notes: string;
    accounts: { platform: Platform; handle: string; status: string }[];
  }[];
  posts: {
    id: string;
    clientId: string;
    title: string;
    format: Format;
    platforms: Platform[];
    status: PostStatus;
    scheduledAt: string | null;
  }[];
}

export const PAGES = ["dashboard", "compose", "calendar", "posts", "clients", "analytics", "library", "agent", "settings"] as const;

/** "2026-12-05T18:30" in the user's local time → ISO (UTC). */
export function localToIso(local: string, tzOffset: number): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(local.trim());
  if (!m) {
    const d = new Date(local);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }
  const [, y, mo, d, h = "10", mi = "00"] = m;
  const utc = Date.UTC(+y, +mo - 1, +d, +h, +mi) + tzOffset * 60_000;
  return new Date(utc).toISOString();
}

export function isoToLocal(iso: string, tzOffset: number) {
  const d = new Date(new Date(iso).getTime() - tzOffset * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

type Result = { ok: true; summary: string; data?: Record<string, unknown> } | { ok: false; error: string };

/**
 * Runs one agent tool against the snapshot. Each successful call returns
 * the StudioAction the browser will apply, and updates the snapshot so
 * later tool calls in the same turn can see what earlier ones created.
 */
export class Executor {
  actions: StudioAction[] = [];
  constructor(public snap: Snapshot) {}

  private findClient(idOrName: unknown) {
    if (typeof idOrName !== "string" || !idOrName) return undefined;
    const q = idOrName.toLowerCase();
    return (
      this.snap.clients.find((c) => c.id === idOrName) ??
      this.snap.clients.find((c) => c.name.toLowerCase() === q) ??
      this.snap.clients.find((c) => c.name.toLowerCase().includes(q) || q.includes(c.name.toLowerCase()))
    );
  }

  run(name: string, input: Record<string, unknown>): Result {
    try {
      switch (name) {
        case "create_post":
          return this.createPost(input);
        case "update_post":
          return this.updatePost(input);
        case "delete_post":
          return this.deletePost(input);
        case "add_client":
          return this.addClient(input);
        case "connect_account":
          return this.connectAccount(input);
        case "navigate":
          return this.navigate(input);
        default:
          return { ok: false, error: `Unknown tool ${name}` };
      }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Tool failed" };
    }
  }

  createPost(input: Record<string, unknown>): Result {
    const client = this.findClient(input.client_id);
    if (!client) return { ok: false, error: `No client matches "${String(input.client_id)}". Known clients: ${this.snap.clients.map((c) => `${c.name} (${c.id})`).join(", ") || "none"}` };
    const format = (FORMATS as readonly string[]).includes(String(input.format)) ? (input.format as Format) : "post";
    let platforms = Array.isArray(input.platforms)
      ? (input.platforms.filter((p) => (PLATFORMS as readonly string[]).includes(String(p))) as Platform[])
      : [];
    if (platforms.length === 0) platforms = client.accounts.length ? [client.accounts[0].platform] : ["instagram"];
    const caption = String(input.caption ?? "").trim();
    if (!caption) return { ok: false, error: "caption is required" };
    const hashtags = Array.isArray(input.hashtags)
      ? input.hashtags.map((h) => String(h).trim()).filter(Boolean).map((h) => (h.startsWith("#") ? h : `#${h}`)).slice(0, 30)
      : [];
    const when = typeof input.scheduled_at === "string" && input.scheduled_at.trim() ? localToIso(input.scheduled_at, this.snap.tzOffset) : null;
    let status: PostStatus = ["draft", "needs_approval", "scheduled"].includes(String(input.status)) ? (input.status as PostStatus) : when ? "scheduled" : "draft";
    if (status === "scheduled" && !when) status = "draft";
    const title = String(input.title ?? "").trim() || caption.split(/[.!?\n]/)[0].slice(0, 48);
    const now = new Date().toISOString();
    const id = uid("po");
    this.actions.push({
      type: "create_post",
      post: { id, clientId: client.id, platforms, format, title, caption, hashtags, media: [], scheduledAt: when, status, createdBy: "agent", createdAt: now, updatedAt: now },
    });
    this.snap.posts.push({ id, clientId: client.id, title, format, platforms, status, scheduledAt: when });
    return { ok: true, summary: `Created ${format} "${title}" for ${client.name} (${status}${when ? `, ${isoToLocal(when, this.snap.tzOffset)}` : ""})`, data: { post_id: id } };
  }

  updatePost(input: Record<string, unknown>): Result {
    const post = this.snap.posts.find((p) => p.id === input.post_id);
    if (!post) return { ok: false, error: `No post with id ${String(input.post_id)}` };
    const patch: Record<string, unknown> = {};
    if (typeof input.title === "string" && input.title) patch.title = input.title;
    if (typeof input.caption === "string" && input.caption) patch.caption = input.caption;
    if (Array.isArray(input.hashtags)) patch.hashtags = input.hashtags.map((h) => (String(h).startsWith("#") ? String(h) : `#${h}`));
    if (typeof input.format === "string" && (FORMATS as readonly string[]).includes(input.format)) patch.format = input.format;
    if (Array.isArray(input.platforms)) {
      const ps = input.platforms.filter((p) => (PLATFORMS as readonly string[]).includes(String(p)));
      if (ps.length) patch.platforms = ps;
    }
    if (typeof input.scheduled_at === "string") {
      patch.scheduledAt = input.scheduled_at.trim() ? localToIso(input.scheduled_at, this.snap.tzOffset) : null;
    }
    if (typeof input.status === "string" && ["draft", "needs_approval", "scheduled", "published"].includes(input.status)) patch.status = input.status;
    if (patch.status === "scheduled" && !(patch.scheduledAt ?? post.scheduledAt)) patch.status = "draft";
    Object.assign(post, { ...patch });
    this.actions.push({ type: "update_post", id: post.id, patch });
    return { ok: true, summary: `Updated "${post.title}"` };
  }

  deletePost(input: Record<string, unknown>): Result {
    const idx = this.snap.posts.findIndex((p) => p.id === input.post_id);
    if (idx < 0) return { ok: false, error: `No post with id ${String(input.post_id)}` };
    const [p] = this.snap.posts.splice(idx, 1);
    this.actions.push({ type: "delete_post", id: p.id });
    return { ok: true, summary: `Deleted "${p.title}"` };
  }

  addClient(input: Record<string, unknown>): Result {
    const name = String(input.name ?? "").trim();
    if (!name) return { ok: false, error: "name is required" };
    const existing = this.snap.clients.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) return { ok: true, summary: `${name} already exists`, data: { client_id: existing.id } };
    const id = uid("cl");
    const client = {
      id,
      name,
      industry: String(input.industry ?? "").trim() || "Business",
      notes: String(input.notes ?? "").trim(),
      color: clientColors[this.snap.clients.length % clientColors.length],
      accounts: [],
      createdAt: new Date().toISOString(),
    };
    this.actions.push({ type: "add_client", client });
    this.snap.clients.push({ id, name: client.name, industry: client.industry, notes: client.notes, accounts: [] });
    return { ok: true, summary: `Added client ${name}`, data: { client_id: id } };
  }

  connectAccount(input: Record<string, unknown>): Result {
    const client = this.findClient(input.client_id);
    if (!client) return { ok: false, error: `No client matches "${String(input.client_id)}"` };
    const platform = String(input.platform) as Platform;
    if (!(PLATFORMS as readonly string[]).includes(platform)) return { ok: false, error: `Unsupported platform ${platform}` };
    const handle = String(input.handle ?? "").trim() || client.name;
    const account = { id: uid("ac"), platform, handle, status: "pending" as const, connectedAt: new Date().toISOString() };
    this.actions.push({ type: "connect_account", clientId: client.id, account });
    client.accounts = [...client.accounts.filter((a) => a.platform !== platform), { platform, handle, status: "pending" }];
    return { ok: true, summary: `Linked ${platform} ${handle} to ${client.name} — waiting for the account owner to authorize access` };
  }

  navigate(input: Record<string, unknown>): Result {
    const page = String(input.page);
    if (!(PAGES as readonly string[]).includes(page)) return { ok: false, error: `Unknown page ${page}` };
    this.actions.push({ type: "navigate", path: page === "dashboard" ? "/mirastudio" : `/mirastudio/${page}` });
    return { ok: true, summary: `Opened ${page}` };
  }
}
