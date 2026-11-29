"use client";

import { useState } from "react";
import Link from "next/link";
import { Link2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { useDialogs } from "@/components/ui/dialogs";
import { clientColors, uid } from "@/lib/studio/meta";
import { ClientAvatar, Empty, Modal, PageHead } from "@/components/studio/ui";
import { AccountAvatar, accountLabel } from "@/components/studio/social";

export default function BrandsPage() {
  const { state, dispatch, social } = useStudio();
  const { confirm, toast } = useDialogs();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: "", industry: "", notes: "" });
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
    toast(`${form.name.trim()} added — now connect its accounts`);
    setForm({ name: "", industry: "", notes: "" });
    setAddOpen(false);
  }

  const now = Date.now();

  return (
    <div className="page">
      <PageHead
        eyebrow="Brands"
        title="Every brand you manage"
        actions={
          <button className="btn-s dark" onClick={() => setAddOpen(true)}>
            <Plus size={15} /> Add brand
          </button>
        }
      />

      {state.clients.length === 0 ? (
        <Empty
          icon={<Users size={22} />}
          title="No brands yet"
          text="Add the first brand you manage — your own business or a client’s."
          action={
            <button className="btn-s dark" onClick={() => setAddOpen(true)}>
              Add brand
            </button>
          }
        />
      ) : (
        <div className="client-grid">
          {state.clients.map((c) => {
            const posts = state.posts.filter((p) => p.clientId === c.id);
            const upcoming = posts.filter((p) => p.scheduledAt && +new Date(p.scheduledAt) > now && p.status === "scheduled").length;
            const published = posts.filter((p) => p.status === "published").length;
            const accounts = social.filter((a) => a.client_id === c.id);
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
                      <h3>{c.name}</h3>
                    )}
                    <span>{c.industry}</span>
                  </div>
                  <button className="icon-btn" aria-label={`Rename ${c.name}`} onClick={() => setEditing(c.id)}>
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Remove ${c.name}`}
                    onClick={async () => {
                      if (await confirm({ title: `Remove ${c.name}?`, body: "This removes the brand and all of its posts from your workspace. Connected accounts stay on the Accounts page.", confirmLabel: "Remove brand", danger: true })) {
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
                    <strong>{upcoming}</strong>
                    <span>Scheduled</span>
                  </div>
                  <div>
                    <strong>{published}</strong>
                    <span>Published</span>
                  </div>
                  <div>
                    <strong>{accounts.length}</strong>
                    <span>Accounts</span>
                  </div>
                </div>

                {accounts.length === 0 ? (
                  <Link className="no-acc compact" href={`/mirastudio/accounts?client=${c.id}`}>
                    <Link2 size={16} />
                    <div>
                      <strong>Connect social accounts</strong>
                      <span>Facebook Page, Instagram or LinkedIn</span>
                    </div>
                  </Link>
                ) : (
                  <ul className="acc-list">
                    {accounts.map((a) => (
                      <li key={a.id}>
                        <AccountAvatar acc={a} size={28} />
                        <div>
                          <strong>{accountLabel(a)}</strong>
                          <span>{a.platform === "facebook" ? "Facebook Page" : a.platform === "instagram" ? "Instagram" : "LinkedIn"}</span>
                        </div>
                        <span className={`acc-state ${a.status}`}>{a.status === "connected" ? "Live" : "Reconnect"}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <label className="lbl small">Brand notes for the agent</label>
                <textarea
                  className="inp notes"
                  rows={2}
                  defaultValue={c.notes}
                  placeholder="Tone, audience, products, offers…"
                  onBlur={(e) => {
                    if (e.target.value !== c.notes) {
                      dispatch({ type: "update_client", id: c.id, patch: { notes: e.target.value } });
                      toast("Brand notes saved");
                    }
                  }}
                />

                <div className="cc-actions">
                  <Link className="btn-s" href={`/mirastudio/accounts?client=${c.id}`}>
                    <Link2 size={14} /> Accounts
                  </Link>
                  <Link className="btn-s dark" href={`/mirastudio/compose?client=${c.id}`}>
                    <Plus size={14} /> New post
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a brand">
        <form className="form-stack" onSubmit={addClient}>
          <label className="lbl">Brand name</label>
          <input className="inp" autoFocus required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Green Leaf Bakery" />
          <label className="lbl">What they do</label>
          <input className="inp" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="e.g. Home bakery, Guwahati" />
          <label className="lbl">Brand notes</label>
          <textarea className="inp" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Tone of voice, audience, hero products, current offers…" />
          <div className="modal-foot">
            <button type="button" className="btn-s" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button className="btn-s dark">Add brand</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
