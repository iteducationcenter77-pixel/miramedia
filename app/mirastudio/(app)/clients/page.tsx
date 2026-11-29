"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Link2, Plus, Trash2, Users } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { useDialogs } from "@/components/ui/dialogs";
import { PLATFORMS, type Platform } from "@/lib/studio/types";
import { clientColors, platformMeta, uid } from "@/lib/studio/meta";
import { ClientAvatar, Empty, Modal, PageHead, PlatformDot } from "@/components/studio/ui";

export default function ClientsPage() {
  const { state, dispatch } = useStudio();
  const { confirm, toast } = useDialogs();
  const [addOpen, setAddOpen] = useState(false);
  const [linkFor, setLinkFor] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", industry: "", notes: "" });
  const [link, setLink] = useState<{ platform: Platform; handle: string }>({ platform: "instagram", handle: "" });
  const [editing, setEditing] = useState<string | null>(null);

  function addClient(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    dispatch({
      type: "add_client",
      client: {
        id: uid("cl"),
        name: form.name.trim(),
        industry: form.industry.trim() || "Business",
        notes: form.notes.trim(),
        color: clientColors[state.clients.length % clientColors.length],
        accounts: [],
        createdAt: new Date().toISOString(),
      },
    });
    setForm({ name: "", industry: "", notes: "" });
    setAddOpen(false);
  }

  function linkAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!linkFor || !link.handle.trim()) return;
    dispatch({
      type: "connect_account",
      clientId: linkFor,
      account: { id: uid("ac"), platform: link.platform, handle: link.handle.trim(), status: "pending", connectedAt: new Date().toISOString() },
    });
    setLink({ platform: "instagram", handle: "" });
    setLinkFor(null);
  }

  const now = Date.now();

  return (
    <div className="page">
      <PageHead
        eyebrow="Clients & accounts"
        title="Every brand, one workspace"
        actions={
          <button className="btn-s dark" onClick={() => setAddOpen(true)}>
            <Plus size={15} /> Add client
          </button>
        }
      />

      <div className="info-bar">
        <Info size={16} />
        <p>
          Link each client’s social accounts here. An account stays <b>pending</b> until its owner grants MIRΛ access through the
          platform’s official business login (Meta Business Suite, LinkedIn Page admin, YouTube Studio). Mark it <b>connected</b> once
          access is granted.
        </p>
      </div>

      {state.clients.length === 0 ? (
        <Empty
          icon={<Users size={22} />}
          title="No clients yet"
          text="Add your first client to start planning their content."
          action={
            <button className="btn-s dark" onClick={() => setAddOpen(true)}>
              Add client
            </button>
          }
        />
      ) : (
        <div className="client-grid">
          {state.clients.map((c) => {
            const posts = state.posts.filter((p) => p.clientId === c.id);
            const upcoming = posts.filter((p) => p.scheduledAt && +new Date(p.scheduledAt) > now).length;
            return (
              <article className="client-card" key={c.id}>
                <div className="cc-top">
                  <ClientAvatar client={c} size={46} />
                  <div className="cc-name">
                    {editing === c.id ? (
                      <input
                        className="inp"
                        defaultValue={c.name}
                        autoFocus
                        onBlur={(e) => {
                          dispatch({ type: "update_client", id: c.id, patch: { name: e.target.value.trim() || c.name } });
                          setEditing(null);
                        }}
                        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                      />
                    ) : (
                      <h3 onDoubleClick={() => setEditing(c.id)}>{c.name}</h3>
                    )}
                    <span>{c.industry}</span>
                  </div>
                  <button
                    className="icon-btn"
                    aria-label={`Remove ${c.name}`}
                    onClick={async () => {
                      if (await confirm({ title: `Remove ${c.name}?`, body: "This removes the brand and all of its posts from your workspace. It can’t be undone.", confirmLabel: "Remove brand", danger: true })) {
                        dispatch({ type: "delete_client", id: c.id });
                        toast(`${c.name} removed`);
                      }
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="cc-stats">
                  <div>
                    <strong>{posts.length}</strong>
                    <span>Total posts</span>
                  </div>
                  <div>
                    <strong>{upcoming}</strong>
                    <span>Upcoming</span>
                  </div>
                  <div>
                    <strong>{c.accounts.length}</strong>
                    <span>Accounts</span>
                  </div>
                </div>

                <ul className="acc-list">
                  {c.accounts.map((a) => (
                    <li key={a.id}>
                      <PlatformDot platform={a.platform} size={26} />
                      <div>
                        <strong>{platformMeta[a.platform].label}</strong>
                        <span>{a.handle}</span>
                      </div>
                      <button
                        className={`acc-status ${a.status}`}
                        title={a.status === "pending" ? "Mark as connected once access is granted" : "Mark as pending"}
                        onClick={() =>
                          dispatch({
                            type: "connect_account",
                            clientId: c.id,
                            account: { ...a, status: a.status === "pending" ? "connected" : "pending" },
                          })
                        }
                      >
                        {a.status === "connected" ? "Connected" : "Pending"}
                      </button>
                      <button
                        className="icon-btn sm"
                        aria-label="Disconnect"
                        onClick={async () => {
                          if (await confirm({ title: `Remove ${a.handle}?`, body: "Scheduled posts for this account won’t be published there any more.", confirmLabel: "Remove", danger: true })) {
                            dispatch({ type: "disconnect_account", clientId: c.id, accountId: a.id });
                          }
                        }}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>

                <label className="lbl small">Brand notes for the agent</label>
                <textarea
                  className="inp notes"
                  rows={2}
                  defaultValue={c.notes}
                  placeholder="Tone, audience, products, offers…"
                  onBlur={(e) => e.target.value !== c.notes && dispatch({ type: "update_client", id: c.id, patch: { notes: e.target.value } })}
                />

                <div className="cc-actions">
                  <button className="btn-s" onClick={() => setLinkFor(c.id)}>
                    <Link2 size={14} /> Link account
                  </button>
                  <Link className="btn-s dark" href={`/mirastudio/compose?client=${c.id}`}>
                    <Plus size={14} /> Post
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add client">
        <form className="form-stack" onSubmit={addClient}>
          <label className="lbl">Brand name</label>
          <input className="inp" autoFocus required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Green Leaf Bakery" />
          <label className="lbl">Industry</label>
          <input className="inp" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="e.g. Home bakery, Guwahati" />
          <label className="lbl">Brand notes</label>
          <textarea className="inp" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Tone of voice, audience, hero products, current offers…" />
          <div className="modal-foot">
            <button type="button" className="btn-s" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button className="btn-s dark">Add client</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!linkFor} onClose={() => setLinkFor(null)} title="Link a social account">
        <form className="form-stack" onSubmit={linkAccount}>
          <label className="lbl">Platform</label>
          <div className="pf-grid">
            {PLATFORMS.map((p) => (
              <button type="button" key={p} className={link.platform === p ? "on" : ""} onClick={() => setLink({ ...link, platform: p })}>
                <PlatformDot platform={p} size={24} />
                {platformMeta[p].label}
              </button>
            ))}
          </div>
          <label className="lbl">Handle or page name</label>
          <input className="inp" required value={link.handle} onChange={(e) => setLink({ ...link, handle: e.target.value })} placeholder="@brandname" />
          <p className="muted small">
            Next step: ask the account owner to add MIRΛ as a partner/admin in the platform’s business settings, then mark the account
            connected.
          </p>
          <div className="modal-foot">
            <button type="button" className="btn-s" onClick={() => setLinkFor(null)}>
              Cancel
            </button>
            <button className="btn-s dark">Link account</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
