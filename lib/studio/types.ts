export const PLATFORMS = ["instagram", "facebook", "linkedin", "youtube", "tiktok", "x", "threads", "gbp", "pinterest", "bluesky"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const FORMATS = ["post", "reel", "story", "carousel", "video"] as const;
export type Format = (typeof FORMATS)[number];

export const STATUSES = ["draft", "needs_approval", "scheduled", "publishing", "published", "failed"] as const;
export type PostStatus = (typeof STATUSES)[number];

export interface Account {
  id: string;
  platform: Platform;
  handle: string;
  status: "connected" | "pending";
  connectedAt: string;
}

export interface Client {
  id: string;
  name: string;
  industry: string;
  color: string;
  notes: string;
  accounts: Account[];
  createdAt: string;
}

export interface Post {
  id: string;
  clientId: string;
  platforms: Platform[];
  format: Format;
  title: string;
  caption: string;
  hashtags: string[];
  media: string[];
  scheduledAt: string | null;
  status: PostStatus;
  createdBy: "team" | "agent";
  createdAt: string;
  updatedAt: string;
  /** Connected social account ids to publish to (MIRΛ Studio → Accounts). */
  targets?: string[];
  /** Filled in by the publisher, per account id. */
  results?: Record<string, PublishResult>;
  publishedAt?: string | null;
}

export interface PublishResult {
  platform?: string;
  name?: string;
  status: "published" | "failed";
  url?: string;
  error?: string;
  at?: string;
}

export interface SocialAccount {
  id: string;
  client_id: string | null;
  platform: Platform;
  provider?: "direct" | "zernio";
  external_id: string;
  name: string | null;
  username: string | null;
  avatar_url: string | null;
  status: "connected" | "expired" | "error";
  error: string | null;
  connected_at: string;
}

export interface MediaItem {
  id: string;
  url: string;
  name: string;
  clientId: string | null;
  addedAt: string;
}

export interface Activity {
  id: string;
  text: string;
  by: "team" | "agent";
  at: string;
}

export interface StudioState {
  version: 1;
  workspace: string;
  clients: Client[];
  posts: Post[];
  media: MediaItem[];
  activity: Activity[];
}

/** Actions the agent (or UI) can apply to the studio. */
export type StudioAction =
  | { type: "create_post"; post: Post }
  | { type: "update_post"; id: string; patch: Partial<Omit<Post, "id">> }
  | { type: "delete_post"; id: string }
  | { type: "add_client"; client: Client }
  | { type: "update_client"; id: string; patch: Partial<Omit<Client, "id" | "accounts">> }
  | { type: "delete_client"; id: string }
  | { type: "connect_account"; clientId: string; account: Account }
  | { type: "disconnect_account"; clientId: string; accountId: string }
  | { type: "add_media"; item: MediaItem }
  | { type: "delete_media"; id: string }
  | { type: "navigate"; path: string }
  | { type: "replace_state"; state: StudioState }
  | { type: "set_workspace"; name: string };

export interface AgentMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AgentResponse {
  reply: string;
  actions: StudioAction[];
  mode: "claude" | "offline";
  notice?: string;
}
