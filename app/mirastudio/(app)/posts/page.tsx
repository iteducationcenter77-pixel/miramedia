"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Copy, ListChecks, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { useDialogs } from "@/components/ui/dialogs";
import { STATUSES, type PostStatus } from "@/lib/studio/types";
import { fmtDateTime, statusMeta, uid } from "@/lib/studio/meta";
import { ClientAvatar, Empty, FormatBadge, PageHead, PlatformStack, StatusBadge } from "@/components/studio/ui";

function PostsList() {
  const { state, dispatch } = useStudio();
  const { confirm, toast } = useDialogs();
  const params = useSearchParams();
  const [status, setStatus] = useState<PostStatus | "all">((params.get("status") as PostStatus) ?? "all");
  const [clientId, setClientId] = useState("all");
  const [q, setQ] = useState("");

  const list = state.posts
    .filter((p) => (status === "all" || p.status === status) && (clientId === "all" || p.clientId === clientId))
    .filter((p) => !q || `${p.title} ${p.caption}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.scheduledAt ?? "9999").localeCompare(b.scheduledAt ?? "9999"));
  const client = (id: string) => state.clients.find((c) => c.id === id);
  const counts = Object.fromEntries(STATUSES.map((s) => [s, state.posts.filter((p) => p.status === s).length]));

  return (
    <div className="page">
      <PageHead
        eyebrow="Posts & queue"
        title="Everything in the pipeline"
        actions={
          <Link href="/mirastudio/compose" className="btn-s dark">
            New post
          </Link>
        }
      />
      <div className="filters">
        <div className="seg">
          <button className={status === "all" ? "on" : ""} onClick={() => setStatus("all")}>
            All <em>{state.posts.length}</em>
          </button>
          {STATUSES.map((s) => (
            <button key={s} className={status === s ? "on" : ""} onClick={() => setStatus(s)}>
              {statusMeta[s].label} <em>{counts[s]}</em>
            </button>
          ))}
        </div>
        <div className="filters-r">
          <select className="inp sel" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="all">All clients</option>
            {state.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input className="inp" placeholder="Search captions…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {list.length === 0 ? (
        <Empty icon={<ListChecks size={22} />} title="Nothing here" text="Try another filter, or ask the agent to create content." />
      ) : (
        <div className="post-table">
          {list.map((p) => (
            <div className="post-row" key={p.id}>
              {p.media[0] ? <img src={p.media[0]} alt="" className="pr-thumb" /> : <span className="pr-thumb blank" />}
              <div className="pr-main">
                <Link href={`/mirastudio/compose?id=${p.id}`} className="pr-title">
                  {p.title}
                </Link>
                <p className="pr-cap">{p.caption}</p>
                <div className="pr-meta">
                  <ClientAvatar client={client(p.clientId)} size={20} />
                  <span>{client(p.clientId)?.name}</span>
                  <span className="sep">·</span>
                  <span>{fmtDateTime(p.scheduledAt)}</span>
                  {p.createdBy === "agent" && <span className="by-agent">by Agent</span>}
                  {p.results &&
                    Object.values(p.results).map((r, i) =>
                      r.status === "published" && r.url ? (
                        <a key={i} className="live-link" href={r.url} target="_blank" rel="noopener noreferrer">
                          View on {r.platform === "facebook" ? "Facebook" : r.platform === "instagram" ? "Instagram" : r.platform === "linkedin" ? "LinkedIn" : "platform"} ↗
                        </a>
                      ) : r.status === "failed" ? (
                        <span key={i} className="fail-note" title={r.error}>
                          {r.name ? `${r.name}: ` : ""}
                          {r.error}
                        </span>
                      ) : null,
                    )}
                </div>
              </div>
              <div className="pr-badges">
                <FormatBadge format={p.format} />
                <StatusBadge status={p.status} />
                <PlatformStack platforms={p.platforms} size={20} />
              </div>
              <div className="pr-actions">
                {p.status === "failed" && (
                  <button
                    className="btn-s"
                    onClick={() => {
                      dispatch({ type: "update_post", id: p.id, patch: { status: "scheduled", scheduledAt: new Date().toISOString(), results: undefined } });
                      toast("Retrying — it will publish within a minute", "info");
                    }}
                  >
                    <RotateCcw size={14} /> Retry
                  </button>
                )}
                {p.status === "needs_approval" && (
                  <button
                    className="btn-s"
                    onClick={() => dispatch({ type: "update_post", id: p.id, patch: { status: p.scheduledAt ? "scheduled" : "draft" } })}
                  >
                    <CheckCircle2 size={14} /> Approve
                  </button>
                )}
                <Link className="icon-btn" href={`/mirastudio/compose?id=${p.id}`} aria-label="Edit">
                  <Pencil size={15} />
                </Link>
                <button
                  className="icon-btn"
                  aria-label="Duplicate"
                  onClick={() => {
                    const now = new Date().toISOString();
                    dispatch({ type: "create_post", post: { ...p, id: uid("po"), title: `${p.title} (copy)`, status: "draft", scheduledAt: null, createdBy: "team", createdAt: now, updatedAt: now } });
                  }}
                >
                  <Copy size={15} />
                </button>
                <button className="icon-btn" aria-label="Delete" onClick={async () => (await confirm({ title: `Delete “${p.title}”?`, confirmLabel: "Delete", danger: true })) && dispatch({ type: "delete_post", id: p.id })}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PostsPage() {
  return (
    <Suspense>
      <PostsList />
    </Suspense>
  );
}
