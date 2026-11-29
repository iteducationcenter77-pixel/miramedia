"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  Heart,
  ImagePlus,
  Link2,
  Loader2,
  MessageCircle,
  Repeat2,
  Send,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { FORMATS, type Format, type Platform, type Post, type PostStatus, type SocialAccount } from "@/lib/studio/types";
import { formatMeta, platformMeta, toLocalInput, uid } from "@/lib/studio/meta";
import { ClientAvatar, Modal, PageHead, StatusBadge } from "@/components/studio/ui";
import { AccountAvatar, accountLabel } from "@/components/studio/social";
import { buildSnapshot } from "@/components/studio/Agent";
import { MiraWord } from "@/components/brand";
import { useAuth } from "@/components/studio/Auth";
import { useDialogs } from "@/components/ui/dialogs";
import { isVideoUrl, uploadImage } from "@/lib/studio/upload";


function nextSlot(hour: number, minute: number, dayOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  if (d.getTime() < Date.now() + 5 * 60_000) d.setDate(d.getDate() + 1);
  return d;
}

function weekendSlot() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(10, 0, 0, 0);
  return d;
}

function Composer() {
  const { state, dispatch, apply, userId, social, publishNow } = useStudio();
  const { session } = useAuth();
  const { confirm, toast } = useDialogs();
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get("id");
  const existing = state.posts.find((p) => p.id === editId);

  const [clientId, setClientId] = useState(existing?.clientId ?? params.get("client") ?? state.clients[0]?.id ?? "");
  const [targets, setTargets] = useState<string[]>(existing?.targets ?? []);
  const [format, setFormat] = useState<Format>(existing?.format ?? "post");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [caption, setCaption] = useState(existing?.caption ?? "");
  const [tags, setTags] = useState(existing?.hashtags.join(" ") ?? "");
  const [media, setMedia] = useState<string[]>(existing?.media ?? []);
  const [when, setWhen] = useState(toLocalInput(existing?.scheduledAt ?? null) || (params.get("date") ? `${params.get("date")}T18:30` : ""));
  const [mode, setMode] = useState<"now" | "schedule" | "draft">("schedule");
  const [pickOpen, setPickOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiBrief, setAiBrief] = useState("");
  const [uploading, setUploading] = useState(false);
  const [working, setWorking] = useState(false);
  const [preview, setPreview] = useState<SocialAccount["platform"]>("instagram");
  const loadedFor = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!existing || loadedFor.current === existing.id) return;
    loadedFor.current = existing.id;
    setClientId(existing.clientId);
    setTargets(existing.targets ?? []);
    setFormat(existing.format);
    setTitle(existing.title);
    setCaption(existing.caption);
    setTags(existing.hashtags.join(" "));
    setMedia(existing.media);
    setWhen(toLocalInput(existing.scheduledAt));
  }, [existing]);

  const client = state.clients.find((c) => c.id === clientId);
  useEffect(() => {
    if (!client && state.clients[0]) setClientId(state.clients[0].id);
  }, [client, state.clients]);

  const brandAccounts = useMemo(() => social.filter((a) => a.client_id === clientId), [social, clientId]);
  const otherAccounts = useMemo(() => social.filter((a) => a.client_id !== clientId), [social, clientId]);
  const chosen = social.filter((a) => targets.includes(a.id));
  const platforms = Array.from(new Set(chosen.map((a) => a.platform))) as Platform[];

  // New post: pre-select the brand's live accounts.
  useEffect(() => {
    if (existing) return;
    setTargets(brandAccounts.filter((a) => a.status === "connected").map((a) => a.id));
  }, [clientId, brandAccounts, existing]);

  useEffect(() => {
    if (platforms.length && !platforms.includes(preview)) setPreview(platforms[0] as SocialAccount["platform"]);
  }, [platforms, preview]);

  const hashtags = useMemo(
    () =>
      tags
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => (t.startsWith("#") ? t : `#${t}`)),
    [tags],
  );
  const fullText = `${caption}${hashtags.length ? `\n\n${hashtags.join(" ")}` : ""}`;
  const hasVideo = media.some(isVideoUrl);

  const issues: string[] = [];
  if (!caption.trim() && !media.length) issues.push("Add a caption or media.");
  if (platforms.includes("instagram") && !media.length) issues.push("Instagram needs a photo or video.");
  if (platforms.includes("youtube") && !hasVideo) issues.push("YouTube needs a video.");
  if (platforms.includes("tiktok") && !hasVideo) issues.push("TikTok needs a video.");
  if (platforms.includes("pinterest") && !media.some((m) => !isVideoUrl(m))) issues.push("Pinterest needs an image.");
  if (format === "reel" && !hasVideo) issues.push("A reel needs a video.");
  if (chosen.some((a) => a.platform === "linkedin" && a.provider !== "zernio") && hasVideo) issues.push("This LinkedIn connection supports photos and text (not video).");
  if (format === "carousel" && media.length < 2) issues.push("A carousel needs at least 2 photos.");
  for (const p of platforms) {
    const lim = platformMeta[p]?.limit;
    if (lim && fullText.length > lim) issues.push(`${platformMeta[p].label} allows up to ${lim.toLocaleString()} characters.`);
  }
  const blockers = targets.length === 0 ? ["Choose at least one connected account."] : issues;

  function toggle(id: string) {
    setTargets((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  function save(status: PostStatus, scheduledAt: string | null): string {
    const now = new Date().toISOString();
    const data = {
      clientId,
      format,
      targets,
      platforms: platforms.length ? platforms : (["instagram"] as Platform[]),
      title: title.trim() || caption.split(/[.!?\n]/)[0].slice(0, 48) || "Untitled",
      caption,
      hashtags,
      media,
      scheduledAt,
      status,
      results: status === "scheduled" || status === "draft" ? undefined : existing?.results,
    };
    if (existing) {
      dispatch({ type: "update_post", id: existing.id, patch: data });
      return existing.id;
    }
    const post: Post = { id: uid("po"), ...data, createdBy: "team", createdAt: now, updatedAt: now };
    dispatch({ type: "create_post", post });
    return post.id;
  }

  async function submit(kind: "now" | "schedule" | "draft" | "approval") {
    if (kind === "draft") {
      save("draft", when ? new Date(when).toISOString() : null);
      toast("Draft saved");
      return router.push("/mirastudio/posts");
    }
    if (kind === "approval") {
      save("needs_approval", when ? new Date(when).toISOString() : null);
      toast("Sent for approval");
      return router.push("/mirastudio/posts?status=needs_approval");
    }
    if (blockers.length) return toast(blockers[0], "err");
    if (kind === "schedule") {
      if (!when) return toast("Pick a date and time, or choose Post now.", "err");
      const at = new Date(when);
      if (at.getTime() < Date.now() - 60_000) return toast("That time has already passed.", "err");
      save("scheduled", at.toISOString());
      toast(`Scheduled for ${at.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`);
      return router.push("/mirastudio/calendar");
    }
    if (!(await confirm({ title: "Publish now?", body: `This goes live on ${chosen.map(accountLabel).join(", ")} right away.`, confirmLabel: "Publish now" }))) return;
    setWorking(true);
    const id = save("scheduled", new Date().toISOString());
    const err = await publishNow(id);
    setWorking(false);
    if (err) toast(err, "err");
    else toast("Published 🎉");
    router.push(`/mirastudio/compose?id=${id}`);
  }

  async function writeWithAgent() {
    if (!client) return;
    setAiBusy(true);
    try {
      const brief = aiBrief.trim() || title || "an engaging post";
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Write a ${format} caption for ${client.name} about: ${brief}. Platforms: ${(platforms.length ? platforms : ["instagram"]).join(", ")}. Create it as a draft post (no schedule).`,
            },
          ],
          snapshot: buildSnapshot(state, social),
        }),
      });
      const data = await res.json();
      const created = (data.actions ?? []).find((a: { type: string }) => a.type === "create_post");
      if (created) {
        setCaption(created.post.caption);
        setTags(created.post.hashtags.join(" "));
        if (!title) setTitle(created.post.title);
        apply((data.actions ?? []).filter((a: { type: string }) => a.type !== "create_post" && a.type !== "navigate"));
        toast("Caption written — edit it any way you like", "info");
      } else toast(data.reply || data.error || "The agent couldn’t write that one.", "err");
    } finally {
      setAiBusy(false);
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    try {
      for (const f of Array.from(files).slice(0, 10)) {
        if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) continue;
        const url = await uploadImage(f, userId);
        setMedia((m) => [...m, url]);
        dispatch({ type: "add_media", item: { id: uid("me"), url, name: f.name, clientId: clientId || null, addedAt: new Date().toISOString() } });
      }
    } catch (e) {
      toast(e instanceof Error ? `Upload failed: ${e.message}` : "Upload failed.", "err");
    } finally {
      setUploading(false);
    }
  }

  if (state.clients.length === 0) {
    return (
      <div className="page">
        <PageHead eyebrow="Create" title="Add a brand first" />
        <p className="muted">
          Posts belong to a brand. <Link href="/mirastudio/clients">Add one on the Brands page</Link>, or ask the agent.
        </p>
      </div>
    );
  }

  const results = existing?.results ? Object.entries(existing.results) : [];
  const handle = chosen.find((a) => a.platform === preview) ?? chosen[0];
  const displayName = handle ? accountLabel(handle).replace(/^@/, "") : client?.name ?? "yourbrand";
  const fmtWhen = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

  return (
    <div className="page">
      <PageHead
        eyebrow={existing ? "Edit post" : "Create"}
        title={existing ? existing.title : "New post"}
        actions={
          <>
            {existing && <StatusBadge status={existing.status} />}
            {existing && (
              <button
                className="btn-s danger"
                onClick={async () => {
                  if (await confirm({ title: "Delete this post?", body: "It will be removed from the calendar and queue.", confirmLabel: "Delete", danger: true })) {
                    dispatch({ type: "delete_post", id: existing.id });
                    toast("Post deleted");
                    router.push("/mirastudio/posts");
                  }
                }}
              >
                <Trash2 size={15} /> Delete
              </button>
            )}
          </>
        }
      />

      {results.length > 0 && (
        <section className={`card pad-lg report ${existing?.status}`}>
          <div className="card-head flat">
            <h2>{existing?.status === "published" ? "Published" : existing?.status === "failed" ? "Publishing failed" : "Publishing report"}</h2>
            {existing?.status === "failed" && (
              <button className="btn-s dark sm" disabled={working} onClick={() => submit("now")}>
                <Repeat2 size={14} /> Try again now
              </button>
            )}
          </div>
          <ul className="report-list">
            {results.map(([k, r]) => (
              <li key={k}>
                {r.status === "published" ? <CheckCircle2 size={17} className="ok" /> : <XCircle size={17} className="bad" />}
                <div>
                  <strong>{r.name || (r.platform ? platformMeta[r.platform as Platform]?.label : "Account")}</strong>
                  <span>{r.status === "published" ? `Live · ${fmtWhen(r.at)}` : r.error}</span>
                </div>
                {r.url && (
                  <a className="btn-s sm" href={r.url} target="_blank" rel="noopener noreferrer">
                    View post <ExternalLink size={12} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="compose">
        <div className="compose-form">
          {/* 1 — Where */}
          <section className="card pad-lg step">
            <div className="step-head">
              <span className="step-no">1</span>
              <div>
                <h2>Where should it go?</h2>
                <p>Pick the brand, then the accounts to publish to.</p>
              </div>
            </div>
            <div className="client-pick">
              {state.clients.map((c) => (
                <button key={c.id} className={c.id === clientId ? "on" : ""} onClick={() => setClientId(c.id)}>
                  <ClientAvatar client={c} size={26} /> {c.name}
                </button>
              ))}
            </div>

            <label className="lbl" style={{ marginTop: 18 }}>
              Publish to
            </label>
            {brandAccounts.length === 0 && otherAccounts.length === 0 ? (
              <div className="no-acc">
                <Link2 size={18} />
                <div>
                  <strong>No social accounts connected yet</strong>
                  <span>Connect {client?.name ?? "this brand"}’s Facebook Page, Instagram or LinkedIn to publish automatically.</span>
                </div>
                <Link className="btn-s dark sm" href={`/mirastudio/accounts?client=${clientId}`}>
                  Connect accounts
                </Link>
              </div>
            ) : (
              <>
                {brandAccounts.length === 0 && <p className="muted small">No accounts for {client?.name} yet — pick from other brands below or connect one.</p>}
                <div className="target-grid">
                  {brandAccounts.map((a) => (
                    <button key={a.id} className={`target ${targets.includes(a.id) ? "on" : ""} ${a.status !== "connected" ? "warn" : ""}`} onClick={() => toggle(a.id)}>
                      <AccountAvatar acc={a} size={34} />
                      <span>
                        <b>{accountLabel(a)}</b>
                        <small>{a.status === "connected" ? platformMeta[a.platform].label : "Reconnect needed"}</small>
                      </span>
                      <span className="tick">{targets.includes(a.id) && <Check size={13} />}</span>
                    </button>
                  ))}
                </div>
                {otherAccounts.length > 0 && (
                  <details className="other-acc">
                    <summary>Other brands’ accounts ({otherAccounts.length})</summary>
                    <div className="target-grid">
                      {otherAccounts.map((a) => (
                        <button key={a.id} className={`target ${targets.includes(a.id) ? "on" : ""}`} onClick={() => toggle(a.id)}>
                          <AccountAvatar acc={a} size={30} />
                          <span>
                            <b>{accountLabel(a)}</b>
                            <small>{state.clients.find((c) => c.id === a.client_id)?.name ?? "No brand"}</small>
                          </span>
                          <span className="tick">{targets.includes(a.id) && <Check size={13} />}</span>
                        </button>
                      ))}
                    </div>
                  </details>
                )}
                <Link className="link-btn" href={`/mirastudio/accounts?client=${clientId}`} style={{ marginTop: 12 }}>
                  <Link2 size={13} /> Connect another account
                </Link>
              </>
            )}
          </section>

          {/* 2 — What */}
          <section className="card pad-lg step">
            <div className="step-head">
              <span className="step-no">2</span>
              <div>
                <h2>What should it say?</h2>
                <p>Write it yourself or let MIRΛ Agent draft it for you.</p>
              </div>
            </div>

            <div className="seg" style={{ marginBottom: 14 }}>
              {FORMATS.map((f) => (
                <button key={f} className={f === format ? "on" : ""} onClick={() => setFormat(f)}>
                  {formatMeta[f].label}
                </button>
              ))}
            </div>

            <div className="ai-row">
              <Sparkles size={16} />
              <input
                value={aiBrief}
                onChange={(e) => setAiBrief(e.target.value)}
                placeholder="What’s it about? e.g. “Diwali 20% off on serums”"
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), writeWithAgent())}
              />
              <button className="btn-s dark" onClick={writeWithAgent} disabled={aiBusy}>
                {aiBusy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />} Write it
              </button>
            </div>

            <label className="lbl">
              Caption
              <span className="count">{fullText.length.toLocaleString()} characters</span>
            </label>
            <textarea className="inp caption" rows={7} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Write a caption that stops the scroll…" />

            <label className="lbl">Hashtags</label>
            <input className="inp" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="#brand #offer #assam" />

            <label className="lbl">Photos & video</label>
            <div
              className="media-row"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFiles(e.dataTransfer.files);
              }}
            >
              {media.map((m, i) => (
                <div className="media-thumb" key={`${m}-${i}`}>
                  {isVideoUrl(m) ? <video src={m} muted playsInline preload="metadata" /> : <img src={m} alt="" />}
                  {i === 0 && media.length > 1 && <em className="cover">Cover</em>}
                  <button aria-label="Remove" onClick={() => setMedia((cur) => cur.filter((_, k) => k !== i))}>
                    <X size={12} />
                  </button>
                </div>
              ))}
              <button className="media-add" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 size={18} className="spin" /> : <Upload size={18} />}
                <span>{uploading ? "Uploading" : "Upload"}</span>
              </button>
              <button className="media-add" onClick={() => setPickOpen(true)}>
                <ImagePlus size={18} />
                <span>Library</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple hidden onChange={(e) => onFiles(e.target.files)} />
            </div>
            <p className="hint">Drag files here. Photos are optimised automatically; videos up to 50 MB.</p>

            <label className="lbl">Internal title (only your team sees this)</label>
            <input className="inp" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Diwali offer reel" />
          </section>

          {/* 3 — When */}
          <section className="card pad-lg step">
            <div className="step-head">
              <span className="step-no">3</span>
              <div>
                <h2>When should it go live?</h2>
                <p>Studio publishes automatically — nobody needs to be online.</p>
              </div>
            </div>
            <div className="when-tabs">
              <button className={mode === "now" ? "on" : ""} onClick={() => setMode("now")}>
                <Zap size={16} />
                <b>Post now</b>
                <small>Goes live immediately</small>
              </button>
              <button className={mode === "schedule" ? "on" : ""} onClick={() => setMode("schedule")}>
                <CalendarClock size={16} />
                <b>Schedule</b>
                <small>Pick a date & time</small>
              </button>
              <button className={mode === "draft" ? "on" : ""} onClick={() => setMode("draft")}>
                <Send size={16} />
                <b>Save for later</b>
                <small>Draft or send for approval</small>
              </button>
            </div>

            {mode === "schedule" && (
              <div className="sched-row">
                <input className="inp" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
                <div className="quick-times">
                  {[
                    { l: "Today 6:30 PM", d: nextSlot(18, 30) },
                    { l: "Tomorrow 11 AM", d: nextSlot(11, 0, 1) },
                    { l: "Tomorrow 7 PM", d: nextSlot(19, 0, 1) },
                    { l: "Weekend 10 AM", d: weekendSlot() },
                  ].map((q) => (
                    <button key={q.l} onClick={() => setWhen(toLocalInput(q.d.toISOString()))}>
                      {q.l}
                    </button>
                  ))}
                </div>
                <p className="hint">Good times for Indian audiences: 11 AM – 1 PM and 6:30 – 9 PM.</p>
              </div>
            )}

            {mode !== "draft" && blockers.length > 0 && (
              <ul className="issues">
                {blockers.map((b) => (
                  <li key={b}>
                    <AlertTriangle size={14} /> {b}
                  </li>
                ))}
              </ul>
            )}

            <div className="save-row">
              {mode === "draft" ? (
                <>
                  <button className="btn-s" onClick={() => submit("approval")}>
                    Send for approval
                  </button>
                  <button className="btn-s dark" onClick={() => submit("draft")}>
                    Save draft
                  </button>
                </>
              ) : mode === "now" ? (
                <button className="btn-s dark lg" disabled={working || blockers.length > 0} onClick={() => submit("now")}>
                  {working ? <Loader2 size={15} className="spin" /> : <Zap size={15} />} {working ? "Publishing…" : "Publish now"}
                </button>
              ) : (
                <button className="btn-s dark lg" disabled={blockers.length > 0 || !when} onClick={() => submit("schedule")}>
                  <CalendarClock size={15} /> Schedule post
                </button>
              )}
            </div>
          </section>
        </div>

        <aside className="compose-preview">
          <div className="pv-tabs">
            {(platforms.length ? platforms : (["instagram"] as Platform[])).filter((p) => ["instagram", "facebook", "linkedin"].includes(p) || platforms.length === 1).map((p) => (
              <button key={p} className={preview === p ? "on" : ""} onClick={() => setPreview(p as SocialAccount["platform"])}>
                {platformMeta[p].label}
              </button>
            ))}
          </div>

          {preview === "linkedin" || preview === "facebook" ? (
            <div className={`pv-card ${preview === "linkedin" ? "li" : "fb"}`}>
              <div className="pv-head">
                {handle ? <AccountAvatar acc={handle} size={40} /> : <ClientAvatar client={client} size={40} />}
                <div>
                  <strong>{displayName}</strong>
                  <small>Just now · 🌐</small>
                </div>
              </div>
              <p className="pv-text">{fullText || <span className="muted">Your post text appears here…</span>}</p>
              {media[0] && (isVideoUrl(media[0]) ? <video className="pv-img" src={media[0]} muted playsInline controls /> : <img className="pv-img" src={media[0]} alt="" />)}
              <div className="pv-actions">
                <span>
                  <ThumbsUp size={15} /> Like
                </span>
                <span>
                  <MessageCircle size={15} /> Comment
                </span>
                <span>
                  {preview === "linkedin" ? <Repeat2 size={15} /> : <Send size={15} />} {preview === "linkedin" ? "Repost" : "Share"}
                </span>
              </div>
            </div>
          ) : (
            <div className={`phone ${format === "reel" || format === "story" ? "tall" : ""}`}>
              <div className="ph-top">
                {handle ? <AccountAvatar acc={handle} size={30} /> : <ClientAvatar client={client} size={30} />}
                <div>
                  <strong>{displayName}</strong>
                  <small>{format === "reel" ? "Reel" : format === "story" ? "Story" : "Instagram"}</small>
                </div>
              </div>
              <div className="ph-media">
                {media[0] ? (
                  isVideoUrl(media[0]) ? <video src={media[0]} muted playsInline autoPlay loop /> : <img src={media[0]} alt="" />
                ) : (
                  <div className="ph-blank">
                    <MiraWord weight={300} style={{ fontSize: 22, opacity: 0.35 }} />
                    <small>Add a photo or video</small>
                  </div>
                )}
                {media.length > 1 && <span className="ph-count">1/{media.length}</span>}
              </div>
              <div className="ph-actions">
                <Heart size={20} />
                <MessageCircle size={20} />
                <Send size={19} />
              </div>
              <div className="ph-cap">
                <strong>{displayName}</strong> {caption || <span className="muted">Your caption appears here…</span>}
                {hashtags.length > 0 && <p className="ph-tags">{hashtags.join(" ")}</p>}
              </div>
            </div>
          )}
          {chosen.length > 0 && (
            <p className="pv-note">
              Publishing to {chosen.length} account{chosen.length === 1 ? "" : "s"}: {chosen.map(accountLabel).join(", ")}
            </p>
          )}
        </aside>
      </div>

      <Modal open={pickOpen} onClose={() => setPickOpen(false)} title="Choose from library" width={720}>
        {state.media.length === 0 ? (
          <p className="muted">Your library is empty — upload photos or videos first.</p>
        ) : (
          <div className="pick-grid">
            {state.media.map((m) => (
              <button
                key={m.id}
                className={media.includes(m.url) ? "on" : ""}
                onClick={() => setMedia((cur) => (cur.includes(m.url) ? cur.filter((x) => x !== m.url) : [...cur, m.url]))}
              >
                {isVideoUrl(m.url) ? <video src={m.url} muted preload="metadata" /> : <img src={m.url} alt={m.name} />}
                {media.includes(m.url) && (
                  <span className="pick-check">
                    <Check size={14} />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <div className="modal-foot">
          <button className="btn-s dark" onClick={() => setPickOpen(false)}>
            Done
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function ComposePage() {
  return (
    <Suspense>
      <Composer />
    </Suspense>
  );
}
