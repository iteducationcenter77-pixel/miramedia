// MIRΛ Studio — social connections and automatic publishing.
//
//   POST /mira-social/start            { platform, clientId }   (Studio user)  → { url } to the platform's login
//   GET  /mira-social/callback/meta|linkedin                    (platform)     → stores accounts, back to Studio
//   POST /mira-social/publish          { postId }               (Studio user)  → publishes one post now
//   POST /mira-social/run              x-mira-cron: <secret>    (scheduler)    → publishes every post that is due
//
// Access tokens never leave the database/server. App credentials come from MIRΛ Admin → Integrations (Vault).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const PUBLIC_URL = "https://hqvnrwmiefnrkmmhxxyr.supabase.co";
const FN_URL = `${PUBLIC_URL}/functions/v1/mira-social`;
const SITE = "https://miramedia.vercel.app";
const GRAPH = "https://graph.facebook.com/v23.0";
const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
  "business_management",
].join(",");

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const back = (q: Record<string, string>) =>
  Response.redirect(`${SITE}/mirastudio/accounts?${new URLSearchParams(q).toString()}`, 302);

type Platform = "facebook" | "instagram" | "linkedin";
interface Account {
  id: string;
  owner: string;
  client_id: string | null;
  platform: Platform;
  external_id: string;
  name: string | null;
  username: string | null;
}
interface PostRow {
  owner: string;
  id: string;
  data: Record<string, unknown>;
}

/* ───────────── helpers ───────────── */

async function signedInUser(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  if (!data.user) return null;
  const { data: acc } = await db.from("mira_accounts").select("status").eq("id", data.user.id).maybeSingle();
  return acc?.status === "approved" ? data.user : null;
}

async function integration(name: "meta" | "linkedin") {
  const { data } = await db.rpc("mira_server_integration", { p_platform: name });
  const row = (data as { app_id: string | null; app_secret: string | null; enabled: boolean }[] | null)?.[0];
  if (!row || !row.enabled || !row.app_id || !row.app_secret) return null;
  return { id: row.app_id, secret: row.app_secret };
}

async function graph(path: string, params: Record<string, string> = {}, method: "GET" | "POST" = "GET") {
  const url = new URL(path.startsWith("http") ? path : `${GRAPH}${path}`);
  let res: Response;
  if (method === "GET") {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    res = await fetch(url);
  } else {
    res = await fetch(url, { method: "POST", body: new URLSearchParams(params) });
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const e = new Error(body.error?.error_user_msg || body.error?.message || `Facebook error ${res.status}`) as Error & { code?: number };
    e.code = body.error?.code;
    throw e;
  }
  return body;
}

function linkedinVersion() {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - 2);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

const absolute = (u: string) => (u.startsWith("/") ? `${SITE}${u}` : u);
const isVideo = (u: string) => /\.(mp4|mov|m4v|webm)(\?|$)/i.test(u);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function saveAccount(owner: string, clientId: string | null, platform: Platform, a: { external_id: string; name?: string; username?: string; avatar_url?: string }, token: { access_token: string; refresh_token?: string | null; expires_at?: string | null }) {
  const { data, error } = await db
    .from("mira_social_accounts")
    .upsert(
      { owner, client_id: clientId, platform, external_id: a.external_id, name: a.name ?? null, username: a.username ?? null, avatar_url: a.avatar_url ?? null, status: "connected", error: null, connected_at: new Date().toISOString() },
      { onConflict: "owner,platform,external_id" },
    )
    .select("id")
    .single();
  if (error) throw error;
  const { error: e2 } = await db
    .from("mira_social_tokens")
    .upsert({ account_id: data.id, access_token: token.access_token, refresh_token: token.refresh_token ?? null, expires_at: token.expires_at ?? null, updated_at: new Date().toISOString() });
  if (e2) throw e2;
}

/* ───────────── connect ───────────── */

async function start(req: Request) {
  const user = await signedInUser(req);
  if (!user) return json({ error: "Sign in to an approved MIRΛ Studio account first." }, 401);
  const { platform, clientId } = await req.json().catch(() => ({}));
  if (platform !== "meta" && platform !== "linkedin") return json({ error: "Unknown platform" }, 400);
  const app = await integration(platform);
  if (!app) return json({ error: "This platform isn’t switched on yet. MIRΛ is setting it up." }, 400);
  const state = crypto.randomUUID();
  await db.from("mira_oauth_states").insert({ state, owner: user.id, platform, client_id: clientId || null });
  const redirect = `${FN_URL}/callback/${platform}`;
  const url =
    platform === "meta"
      ? `https://www.facebook.com/v23.0/dialog/oauth?${new URLSearchParams({ client_id: app.id, redirect_uri: redirect, state, response_type: "code", scope: META_SCOPES })}`
      : `https://www.linkedin.com/oauth/v2/authorization?${new URLSearchParams({ response_type: "code", client_id: app.id, redirect_uri: redirect, state, scope: "openid profile w_member_social" })}`;
  return json({ url });
}

async function callback(platform: "meta" | "linkedin", url: URL) {
  const stateId = url.searchParams.get("state") || "";
  const { data: st } = await db.from("mira_oauth_states").select("*").eq("state", stateId).maybeSingle();
  if (stateId) await db.from("mira_oauth_states").delete().eq("state", stateId);
  if (!st || st.platform !== platform || Date.now() - new Date(st.created_at).getTime() > 20 * 60_000) {
    return back({ error: "The connection link expired. Please try again." });
  }
  if (url.searchParams.get("error")) {
    return back({ error: url.searchParams.get("error_description") || "Connection was cancelled." });
  }
  const code = url.searchParams.get("code") || "";
  const app = await integration(platform);
  if (!app) return back({ error: "This platform isn’t switched on yet." });
  const redirect = `${FN_URL}/callback/${platform}`;

  try {
    if (platform === "meta") {
      const short = await graph("/oauth/access_token", { client_id: app.id, client_secret: app.secret, redirect_uri: redirect, code });
      const long = await graph("/oauth/access_token", { grant_type: "fb_exchange_token", client_id: app.id, client_secret: app.secret, fb_exchange_token: short.access_token });
      const pages = await graph("/me/accounts", {
        access_token: long.access_token,
        fields: "id,name,access_token,picture{url},instagram_business_account{id,username,name,profile_picture_url}",
        limit: "100",
      });
      let n = 0;
      for (const p of pages.data ?? []) {
        await saveAccount(st.owner, st.client_id, "facebook", { external_id: p.id, name: p.name, avatar_url: p.picture?.data?.url }, { access_token: p.access_token });
        n++;
        const ig = p.instagram_business_account;
        if (ig?.id) {
          await saveAccount(st.owner, st.client_id, "instagram", { external_id: ig.id, name: ig.name || ig.username, username: ig.username, avatar_url: ig.profile_picture_url }, { access_token: p.access_token });
          n++;
        }
      }
      if (!n) return back({ error: "No Facebook Pages were shared. Choose at least one Page (and its Instagram account) when Facebook asks." });
      return back({ connected: "meta", count: String(n) });
    }

    const tokRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirect, client_id: app.id, client_secret: app.secret }),
    });
    const tok = await tokRes.json();
    if (!tokRes.ok || !tok.access_token) throw new Error(tok.error_description || "LinkedIn didn’t return an access token.");
    const me = await (await fetch("https://api.linkedin.com/v2/userinfo", { headers: { Authorization: `Bearer ${tok.access_token}` } })).json();
    if (!me.sub) throw new Error("Couldn’t read the LinkedIn profile.");
    await saveAccount(
      st.owner,
      st.client_id,
      "linkedin",
      { external_id: me.sub, name: me.name, avatar_url: me.picture },
      { access_token: tok.access_token, refresh_token: tok.refresh_token ?? null, expires_at: tok.expires_in ? new Date(Date.now() + tok.expires_in * 1000).toISOString() : null },
    );
    return back({ connected: "linkedin", count: "1" });
  } catch (e) {
    return back({ error: e instanceof Error ? e.message : "Connection failed." });
  }
}

/* ───────────── publish ───────────── */

async function waitForContainer(id: string, token: string) {
  for (let i = 0; i < 30; i++) {
    const s = await graph(`/${id}`, { fields: "status_code,status", access_token: token });
    if (s.status_code === "FINISHED") return;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram couldn’t process the media (${s.status || s.status_code}).`);
    await sleep(3000);
  }
  throw new Error("Instagram is still processing the video. It will be retried.");
}

async function toFacebook(acc: Account, token: string, text: string, media: string[]) {
  let postId: string;
  if (!media.length) {
    postId = (await graph(`/${acc.external_id}/feed`, { message: text, access_token: token }, "POST")).id;
  } else if (isVideo(media[0])) {
    postId = (await graph(`/${acc.external_id}/videos`, { file_url: media[0], description: text, access_token: token }, "POST")).id;
  } else if (media.length === 1) {
    const r = await graph(`/${acc.external_id}/photos`, { url: media[0], message: text, access_token: token }, "POST");
    postId = r.post_id || r.id;
  } else {
    const ids: string[] = [];
    for (const m of media.filter((u) => !isVideo(u)).slice(0, 10)) {
      ids.push((await graph(`/${acc.external_id}/photos`, { url: m, published: "false", access_token: token }, "POST")).id);
    }
    const params: Record<string, string> = { message: text, access_token: token };
    ids.forEach((id, i) => (params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id })));
    postId = (await graph(`/${acc.external_id}/feed`, params, "POST")).id;
  }
  let permalink = "";
  try {
    permalink = (await graph(`/${postId}`, { fields: "permalink_url", access_token: token })).permalink_url || "";
  } catch {
    permalink = `https://www.facebook.com/${postId}`;
  }
  return { id: postId, permalink };
}

async function toInstagram(acc: Account, token: string, text: string, media: string[], format: string) {
  if (!media.length) throw new Error("Instagram posts need a photo or video.");
  const ig = acc.external_id;
  let creation: string;
  if (format === "story") {
    const p: Record<string, string> = { media_type: "STORIES", access_token: token };
    if (isVideo(media[0])) p.video_url = media[0];
    else p.image_url = media[0];
    creation = (await graph(`/${ig}/media`, p, "POST")).id;
    if (isVideo(media[0])) await waitForContainer(creation, token);
  } else if (media.length > 1 && format !== "reel" && format !== "video") {
    const children: string[] = [];
    for (const m of media.slice(0, 10)) {
      const p: Record<string, string> = { is_carousel_item: "true", access_token: token };
      if (isVideo(m)) {
        p.media_type = "VIDEO";
        p.video_url = m;
      } else p.image_url = m;
      const id = (await graph(`/${ig}/media`, p, "POST")).id;
      if (isVideo(m)) await waitForContainer(id, token);
      children.push(id);
    }
    creation = (await graph(`/${ig}/media`, { media_type: "CAROUSEL", children: children.join(","), caption: text, access_token: token }, "POST")).id;
    await waitForContainer(creation, token);
  } else if (isVideo(media[0])) {
    creation = (await graph(`/${ig}/media`, { media_type: "REELS", video_url: media[0], caption: text, access_token: token }, "POST")).id;
    await waitForContainer(creation, token);
  } else {
    creation = (await graph(`/${ig}/media`, { image_url: media[0], caption: text, access_token: token }, "POST")).id;
  }
  const id = (await graph(`/${ig}/media_publish`, { creation_id: creation, access_token: token }, "POST")).id;
  let permalink = "";
  try {
    permalink = (await graph(`/${id}`, { fields: "permalink", access_token: token })).permalink || "";
  } catch {
    /* permalink is optional */
  }
  return { id, permalink };
}

async function toLinkedIn(acc: Account, token: string, text: string, media: string[]) {
  const author = `urn:li:person:${acc.external_id}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    "LinkedIn-Version": linkedinVersion(),
    "X-Restli-Protocol-Version": "2.0.0",
    "Content-Type": "application/json",
  };
  const images: string[] = [];
  for (const m of media.slice(0, 9)) {
    if (isVideo(m)) throw new Error("Video posts to LinkedIn aren’t supported yet — use a photo or text.");
    const init = await fetch("https://api.linkedin.com/rest/images?action=initializeUpload", {
      method: "POST",
      headers,
      body: JSON.stringify({ initializeUploadRequest: { owner: author } }),
    });
    const ij = await init.json();
    if (!init.ok) throw new Error(ij.message || "LinkedIn rejected the image upload.");
    const bytes = await (await fetch(m)).arrayBuffer();
    const put = await fetch(ij.value.uploadUrl, { method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: bytes });
    if (!put.ok) throw new Error("Uploading the image to LinkedIn failed.");
    images.push(ij.value.image);
  }
  const body: Record<string, unknown> = {
    author,
    commentary: text.replace(/([\\(){}\[\]<>@|~_*#])/g, "\\$1"),
    visibility: "PUBLIC",
    distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };
  if (images.length === 1) body.content = { media: { id: images[0] } };
  if (images.length > 1) body.content = { multiImage: { images: images.map((id) => ({ id })) } };
  const res = await fetch("https://api.linkedin.com/rest/posts", { method: "POST", headers, body: JSON.stringify(body) });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    const e = new Error(j.message || `LinkedIn error ${res.status}`) as Error & { code?: number };
    if (res.status === 401) e.code = 190;
    throw e;
  }
  const urn = res.headers.get("x-restli-id") || "";
  return { id: urn, permalink: urn ? `https://www.linkedin.com/feed/update/${urn}` : "" };
}

async function publishPost(row: PostRow) {
  const post = row.data as {
    clientId?: string;
    platforms?: string[];
    targets?: string[];
    caption?: string;
    hashtags?: string[];
    media?: string[];
    format?: string;
  };
  const text = [post.caption || "", (post.hashtags || []).join(" ")].filter(Boolean).join("\n\n").trim();
  const media = (post.media || []).map(absolute);

  let q = db.from("mira_social_accounts").select("id, owner, client_id, platform, external_id, name, username").eq("owner", row.owner).eq("status", "connected");
  if (post.targets && post.targets.length) q = q.in("id", post.targets);
  else q = q.eq("client_id", post.clientId || "").in("platform", post.platforms || []);
  const { data: accounts } = await q;

  const results: Record<string, unknown> = {};
  let ok = 0;
  if (!accounts || accounts.length === 0) {
    results.none = { status: "failed", error: "No connected social account was chosen for this post. Connect an account and pick it in the composer.", at: new Date().toISOString() };
  }
  for (const acc of (accounts ?? []) as Account[]) {
    const { data: tok } = await db.from("mira_social_tokens").select("access_token").eq("account_id", acc.id).maybeSingle();
    try {
      if (!tok) throw new Error("This account needs to be reconnected.");
      const r =
        acc.platform === "facebook"
          ? await toFacebook(acc, tok.access_token, text, media)
          : acc.platform === "instagram"
            ? await toInstagram(acc, tok.access_token, text, media, post.format || "post")
            : await toLinkedIn(acc, tok.access_token, text, media);
      ok++;
      results[acc.id] = { platform: acc.platform, name: acc.name || acc.username, status: "published", url: r.permalink, at: new Date().toISOString() };
      await db.from("mira_publish_log").insert({ owner: row.owner, post_id: row.id, account_id: acc.id, platform: acc.platform, status: "published", external_post_id: r.id, permalink: r.permalink });
    } catch (e) {
      const err = e as Error & { code?: number };
      results[acc.id] = { platform: acc.platform, name: acc.name || acc.username, status: "failed", error: err.message, at: new Date().toISOString() };
      await db.from("mira_publish_log").insert({ owner: row.owner, post_id: row.id, account_id: acc.id, platform: acc.platform, status: "failed", error: err.message });
      if (err.code === 190) await db.from("mira_social_accounts").update({ status: "expired", error: "Please reconnect this account." }).eq("id", acc.id);
    }
  }

  // Merge into the latest version of the post (the user may have edited other fields meanwhile).
  const { data: cur } = await db.from("mira_posts").select("data").eq("owner", row.owner).eq("id", row.id).maybeSingle();
  const now = new Date().toISOString();
  const next = { ...(cur?.data ?? row.data), status: ok > 0 ? "published" : "failed", results, publishedAt: ok > 0 ? now : null, updatedAt: now };
  await db.from("mira_posts").update({ data: next, updated_at: now }).eq("owner", row.owner).eq("id", row.id);
  return { status: next.status, results };
}

/* ───────────── router ───────────── */

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*\/mira-social/, "") || "/";

  try {
    if (req.method === "POST" && path === "/start") return await start(req);
    if (req.method === "GET" && path === "/callback/meta") return await callback("meta", url);
    if (req.method === "GET" && path === "/callback/linkedin") return await callback("linkedin", url);

    if (req.method === "POST" && path === "/publish") {
      const user = await signedInUser(req);
      if (!user) return json({ error: "Sign in to an approved MIRΛ Studio account first." }, 401);
      const { postId } = await req.json().catch(() => ({}));
      const { data } = await db.rpc("mira_server_claim_post", { p_owner: user.id, p_id: String(postId || "") });
      const row = (data as PostRow[] | null)?.[0];
      if (!row) return json({ error: "That post is already publishing or was published." }, 409);
      return json(await publishPost(row));
    }

    if (req.method === "POST" && path === "/run") {
      const { data: secret } = await db.rpc("mira_server_cron_secret");
      if (!secret || req.headers.get("x-mira-cron") !== secret) return json({ error: "Forbidden" }, 403);
      const started = Date.now();
      const { data } = await db.rpc("mira_server_claim_due", { p_limit: 5 });
      const done: unknown[] = [];
      for (const row of (data as PostRow[] | null) ?? []) {
        if (Date.now() - started > 110_000) {
          // Out of time: hand the rest back to the next run.
          await db.from("mira_posts").update({ data: { ...row.data, status: "scheduled" } }).eq("owner", row.owner).eq("id", row.id);
          continue;
        }
        done.push({ id: row.id, ...(await publishPost(row)) });
      }
      return json({ published: done.length, done });
    }

    return json({ error: "Not found" }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Server error" }, 500);
  }
});
