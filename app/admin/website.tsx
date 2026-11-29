"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import { normalizeContent, type Package, type SiteContent } from "@/lib/site";

/* ───────────── Website editor ───────────── */

export function WebsiteEditor({ initial, onSave }: { initial: SiteContent; onSave: (c: SiteContent) => Promise<string | null> }) {
  const [c, setC] = useState<SiteContent>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setC(initial), [initial]);
  const set = (k: keyof SiteContent) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setC((v) => ({ ...v, [k]: e.target.value }));
  const setPkg = (i: number, patch: Partial<Package>) => setC((v) => ({ ...v, packages: v.packages.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));

  return (
    <div className="web-edit">
      <section className="card pad-lg">
        <h2 className="set-h">Hero</h2>
        <label className="lbl">Brand line</label>
        <input className="inp" value={c.tagline} onChange={set("tagline")} placeholder="Market smarter. Reach higher." />
        <p className="hint">The first sentence shows light, the second bold.</p>
        <label className="lbl">Introduction (after “MIRΛ”)</label>
        <textarea className="inp" rows={3} value={c.heroLead} onChange={set("heroLead")} />
      </section>

      <section className="card pad-lg">
        <h2 className="set-h">Contact details</h2>
        <div className="grid2">
          <div>
            <label className="lbl">Email</label>
            <input className="inp" value={c.email} onChange={set("email")} />
          </div>
          <div>
            <label className="lbl">Phone</label>
            <input className="inp" value={c.phone} onChange={set("phone")} placeholder="+91 …" />
          </div>
          <div>
            <label className="lbl">WhatsApp number</label>
            <input className="inp" value={c.whatsapp} onChange={set("whatsapp")} placeholder="919000000000 (with country code)" />
          </div>
          <div>
            <label className="lbl">Instagram handle</label>
            <input className="inp" value={c.instagram} onChange={set("instagram")} placeholder="miramedia.in" />
          </div>
          <div>
            <label className="lbl">Address</label>
            <input className="inp" value={c.address} onChange={set("address")} />
          </div>
          <div>
            <label className="lbl">Founder</label>
            <input className="inp" value={c.founder} onChange={set("founder")} />
          </div>
        </div>
      </section>

      <section className="card pad-lg">
        <div className="card-head flat">
          <h2 className="set-h" style={{ margin: 0 }}>
            Packages
          </h2>
          <button
            className="btn-s sm"
            onClick={() => setC((v) => ({ ...v, packages: [...v.packages, { name: "New plan", price: "₹", period: "/ month", blurb: "", features: [], featured: false }] }))}
          >
            <Plus size={13} /> Add package
          </button>
        </div>
        <div className="pkg-grid">
          {c.packages.map((p, i) => (
            <div className={`pkg ${p.featured ? "feat" : ""}`} key={i}>
              <div className="grid2">
                <div>
                  <label className="lbl">Name</label>
                  <input className="inp" value={p.name} onChange={(e) => setPkg(i, { name: e.target.value })} />
                </div>
                <div>
                  <label className="lbl">Price</label>
                  <input className="inp" value={p.price} onChange={(e) => setPkg(i, { price: e.target.value })} />
                </div>
              </div>
              <label className="lbl">Period</label>
              <input className="inp" value={p.period} onChange={(e) => setPkg(i, { period: e.target.value })} placeholder="/ month" />
              <label className="lbl">Short description</label>
              <textarea className="inp" rows={2} value={p.blurb} onChange={(e) => setPkg(i, { blurb: e.target.value })} />
              <label className="lbl">Features (one per line)</label>
              <textarea className="inp" rows={5} value={p.features.join("\n")} onChange={(e) => setPkg(i, { features: e.target.value.split("\n") })} />
              <div className="pkg-foot">
                <label className="check">
                  <input type="checkbox" checked={p.featured} onChange={(e) => setPkg(i, { featured: e.target.checked })} /> Highlight as “Most chosen”
                </label>
                <button className="icon-btn" aria-label="Remove package" onClick={() => setC((v) => ({ ...v, packages: v.packages.filter((_, k) => k !== i) }))}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="save-bar">
        {msg && <span className={msg.ok ? "ok" : "err"}>{msg.text}</span>}
        <button className="btn-s" onClick={() => setC(initial)}>
          Undo changes
        </button>
        <button
          className="btn-s dark"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            const clean = normalizeContent({ ...c, packages: c.packages.map((p) => ({ ...p, features: p.features.map((f) => f.trim()).filter(Boolean) })) });
            const err = await onSave(clean);
            setBusy(false);
            setMsg(err ? { ok: false, text: err } : { ok: true, text: "Saved — the website is updated." });
          }}
        >
          {busy ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Publish to website
        </button>
      </div>
    </div>
  );
}

