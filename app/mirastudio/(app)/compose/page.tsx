"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarClock, Check, Heart, ImagePlus, Loader2, MessageCircle, Send, Sparkles, Trash2, Upload, X } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { FORMATS, type Format, type Platform, type Post, type PostStatus } from "@/lib/studio/types";
import { formatMeta, platformMeta, toLocalInput, uid } from "@/lib/studio/meta";
import { ClientAvatar, Modal, PageHead, PlatformDot } from "@/components/studio/ui";
import { buildSnapshot } from "@/components/studio/Agent";
import { MiraWord } from "@/components/brand";
import { useAuth } from "@/components/studio/Auth";
import { useDialogs } from "@/components/ui/dialogs";
import { uploadImage } from "@/lib/studio/upload";

function Composer() {
  const { state, dispatch, apply, userId } = useStudio();
  const { session } = useAuth();
  const { confirm, toast } = useDialogs();
  const [uploading, setUploading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get("id");
  const existing = state.posts.find((p) => p.id === editId);

  const [clientId, setClientId] = useState(existing?.clientId ?? params.get("client") ?? state.clients[0]?.id ?? "");
  const [format, setFormat] = useState<Format>(existing?.format ?? "post");
  const [platforms, setPlatforms] = useState<Platform[]>(existing?.platforms ?? []);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [caption, setCaption] = useState(existing?.caption ?? "");
  const [tags, setTags] = useState(existing?.hashtags.join(" ") ?? "");
  const [media, setMedia] = useState<string[]>(existing?.media ?? []);
  const [when, setWhen] = useState(toLocalInput(existing?.scheduledAt ?? null) || (params.get("date") ? `${params.get("date")}T18:30` : ""));
  const [pickOpen, setPickOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiBrief, setAiBrief] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load a post once the store hydrates from storage.
  useEffect(() => {
    if (!existing || loadedFor.current === existing.id) return;
    loadedFor.current = existing.id;
    setClientId(existing.clientId);
    setFormat(existing.format);
    setPlatforms(existing.platforms);
    setTitle(existing.title);
    setCaption(existing.caption);
    setTags(existing.hashtags.join(" "));
    setMedia(existing.media);
    setWhen(toLocalInput(existing.scheduledAt));
  }, [existing]);

  const client = state.clients.find((c) => c.id === clientId);
  const linked = client?.accounts.map((a) => a.platform) ?? [];

  useEffect(() => {
    if (!client && state.clients[0]) setClientId(state.clients[0].id);
  }, [client, state.clients]);

  useEffect(() => {
    if (!existing && client && platforms.length === 0 && linked.length) setPlatforms([linked[0]]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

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
  const tightest = platforms.length ? Math.min(...platforms.map((p) => platformMeta[p].limit)) : 2200;
  const over = fullText.length > tightest;
  const handle = client?.accounts.find((a) => a.platform === "instagram")?.handle ?? client?.accounts[0]?.handle ?? client?.name ?? "yourbrand";

  function toggle(p: Platform) {
    setPlatforms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  }

  function save(status: PostStatus) {
    if (!client) return;
    const scheduledAt = when ? new Date(when).toISOString() : null;
    const finalStatus: PostStatus = status === "scheduled" && !scheduledAt ? "draft" : status;
    const now = new Date().toISOString();
    const data = {
      clientId,
      format,
      platforms: platforms.length ? platforms : linked.slice(0, 1).length ? linked.slice(0, 1) : (["instagram"] as Platform[]),
      title: title.trim() || caption.split(/[.!?\n]/)[0].slice(0, 48) || "Untitled",
      caption,
      hashtags,
      media,
      scheduledAt,
      status: finalStatus,
    };
    if (existing) {
      dispatch({ type: "update_post", id: existing.id, patch: data });
    } else {
      const post: Post = { id: uid("po"), ...data, createdBy: "team", createdAt: now, updatedAt: now };
      dispatch({ type: "create_post", post });
    }
    setSaved(finalStatus);
    setTimeout(() => router.push(finalStatus === "scheduled" ? "/mirastudio/calendar" : "/mirastudio/posts"), 650);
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
              content: `Write a ${format} caption for ${client.name} about: ${brief}. Platforms: ${(platforms.length ? platforms : linked).join(", ")}. Create it as a draft post (no schedule).`,
            },
          ],
          snapshot: buildSnapshot(state),
        }),
      });
      const data = await res.json();
      const created = (data.actions ?? []).find((a: { type: string }) => a.type === "create_post");
      if (created) {
        setCaption(created.post.caption);
        setTags(created.post.hashtags.join(" "));
        if (!title) setTitle(created.post.title);
        // Keep only the text in the composer — don't add a duplicate draft.
        apply((data.actions ?? []).filter((a: { type: string }) => a.type !== "create_post" && a.type !== "navigate"));
      }
    } finally {
      setAiBusy(false);
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    try {
      for (const f of Array.from(files).slice(0, 10)) {
        if (!f.type.startsWith("image/")) continue;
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
        <PageHead eyebrow="Compose" title="Add a client first" />
        <p className="muted">Posts belong to a client. Add one on the Clients page, or ask the agent.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHead
        eyebrow={existing ? "Edit content" : "Compose"}
        title={existing ? existing.title : "Create content"}
        actions={
          existing && (
            <button
              className="btn-s danger"
              onClick={async () => {
                if (await confirm({ title: "Delete this post?", body: "It will be removed from the calendar and queue.", confirmLabel: "Delete", danger: true })) {
                  dispatch({ type: "delete_post", id: existing.id });
                  router.push("/mirastudio/posts");
                }
              }}
            >
              <Trash2 size={15} /> Delete
            </button>
          )
        }
      />

      <div className="compose">
        <div className="compose-form">
          <section className="card pad-lg">
            <label className="lbl">Client</label>
            <div className="client-pick">
              {state.clients.map((c) => (
                <button key={c.id} className={c.id === clientId ? "on" : ""} onClick={() => setClientId(c.id)}>
                  <ClientAvatar client={c} size={26} /> {c.name}
                </button>
              ))}
            </div>

            <label className="lbl">Format</label>
            <div className="seg">
              {FORMATS.map((f) => (
                <button key={f} className={f === format ? "on" : ""} onClick={() => setFormat(f)}>
                  {formatMeta[f].label}
                </button>
              ))}
            </div>

            <label className="lbl">Publish to</label>
            {linked.length === 0 ? (
              <p className="muted small">No accounts linked for this client yet — link them on the Clients page.</p>
            ) : (
              <div className="pf-pick">
                {client!.accounts.map((a) => (
                  <button key={a.id} className={platforms.includes(a.platform) ? "on" : ""} onClick={() => toggle(a.platform)}>
                    <PlatformDot platform={a.platform} size={22} />
                    <span>
                      {platformMeta[a.platform].label}
                      <small>{a.handle}</small>
                    </span>
                    {platforms.includes(a.platform) && <Check size={15} className="pf-check" />}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="card pad-lg">
            <div className="ai-row">
              <Sparkles size={16} />
              <input
                value={aiBrief}
                onChange={(e) => setAiBrief(e.target.value)}
                placeholder="Tell the agent what this is about — e.g. “Diwali 20% off on serums”"
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), writeWithAgent())}
              />
              <button className="btn-s dark" onClick={writeWithAgent} disabled={aiBusy}>
                {aiBusy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />} Write it
              </button>
            </div>

            <label className="lbl">Title (internal)</label>
            <input className="inp" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Diwali offer reel" />

            <label className="lbl">
              Caption
              <span className={`count ${over ? "over" : ""}`}>
                {fullText.length} / {tightest.toLocaleString()}
              </span>
            </label>
            <textarea className="inp" rows={7} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Write a caption that stops the scroll…" />

            <label className="lbl">Hashtags</label>
            <input className="inp" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="#brand #offer #assam" />

            <label className="lbl">Media</label>
            <div className="media-row">
              {media.map((m, i) => (
                <div className="media-thumb" key={i}>
                  <img src={m} alt="" />
                  <button aria-label="Remove" onClick={() => setMedia((cur) => cur.filter((_, k) => k !== i))}>
                    <X size={12} />
                  </button>
                </div>
              ))}
              <button className="media-add" onClick={() => setPickOpen(true)}>
                <ImagePlus size={18} />
                <span>Library</span>
              </button>
              <button className="media-add" onClick={() => fileRef.current?.click()}>
                {uploading ? <Loader2 size={18} className="spin" /> : <Upload size={18} />}
                <span>{uploading ? "Uploading" : "Upload"}</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
            </div>
          </section>

          <section className="card pad-lg">
            <label className="lbl">
              <CalendarClock size={15} /> Schedule
            </label>
            <div className="sched-row">
              <input className="inp" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
              <div className="quick-times">
                {[
                  { l: "Today 6:30 PM", d: 0, h: 18, m: 30 },
                  { l: "Tomorrow 11 AM", d: 1, h: 11, m: 0 },
                  { l: "Tomorrow 7 PM", d: 1, h: 19, m: 0 },
                ].map((q) => (
                  <button
                    key={q.l}
                    onClick={() => {
                      const d = new Date();
                      d.setDate(d.getDate() + q.d);
                      d.setHours(q.h, q.m, 0, 0);
                      setWhen(toLocalInput(d.toISOString()));
                    }}
                  >
                    {q.l}
                  </button>
                ))}
              </div>
            </div>
            <div className="save-row">
              <button className="btn-s" onClick={() => save("draft")}>
                Save draft
              </button>
              <button className="btn-s" onClick={() => save("needs_approval")}>
                Send for approval
              </button>
              <button className="btn-s dark" onClick={() => save("scheduled")} disabled={!when || !caption.trim()}>
                <Send size={15} /> Schedule
              </button>
            </div>
            {saved && (
              <p className="saved-note">
                <Check size={14} /> Saved as {saved.replace("_", " ")}.
              </p>
            )}
          </section>
        </div>

        <aside className="compose-preview">
          <p className="eyebrow">Live preview</p>
          <div className={`phone ${format === "reel" || format === "story" ? "tall" : ""}`}>
            <div className="ph-top">
              <ClientAvatar client={client} size={30} />
              <div>
                <strong>{handle.replace(/^@/, "")}</strong>
                <small>{platforms[0] ? platformMeta[platforms[0]].label : "Instagram"}</small>
              </div>
            </div>
            <div className="ph-media">
              {media[0] ? (
                <img src={media[0]} alt="" />
              ) : (
                <div className="ph-blank">
                  <MiraWord weight={300} style={{ fontSize: 22, opacity: 0.35 }} />
                  <small>Add media</small>
                </div>
              )}
              {format === "carousel" && media.length > 1 && <span className="ph-count">1/{media.length}</span>}
              {format === "reel" && <span className="ph-reel">Reel</span>}
            </div>
            <div className="ph-actions">
              <Heart size={20} />
              <MessageCircle size={20} />
              <Send size={19} />
            </div>
            <div className="ph-cap">
              <strong>{handle.replace(/^@/, "")}</strong> {caption || <span className="muted">Your caption appears here…</span>}
              {hashtags.length > 0 && <p className="ph-tags">{hashtags.join(" ")}</p>}
            </div>
          </div>
        </aside>
      </div>

      <Modal open={pickOpen} onClose={() => setPickOpen(false)} title="Choose from library" width={720}>
        <div className="pick-grid">
          {state.media.map((m) => (
            <button
              key={m.id}
              className={media.includes(m.url) ? "on" : ""}
              onClick={() => setMedia((cur) => (cur.includes(m.url) ? cur.filter((x) => x !== m.url) : [...cur, m.url]))}
            >
              <img src={m.url} alt={m.name} />
              {media.includes(m.url) && (
                <span className="pick-check">
                  <Check size={14} />
                </span>
              )}
            </button>
          ))}
        </div>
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
