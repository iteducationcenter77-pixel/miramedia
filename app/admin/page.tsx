"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ExternalLink,
  Globe,
  Inbox,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase";
import { defaultContent, normalizeContent, type Package, type SiteContent } from "@/lib/site";
import { MiraWord } from "@/components/brand";

type Status = "pending" | "approved" | "paused" | "rejected";
interface StudioRow {
  id: string;
  email: string | null;
  full_name: string | null;
  business_name: string | null;
  phone: string | null;
  status: Status;
  status_note: string | null;
  created_at: string;
  clients: number;
  posts: number;
  last_activity: string | null;
}
interface InstituteRow {
  id: string;
  email: string | null;
  institute_name: string | null;
  status: Status;
  status_note: string | null;
  created_at: string;
  students: number;
  payments: number;
  collected: number;
  last_activity: string | null;
}
interface Lead {
  id: string;
  name: string;
  business: string | null;
  phone: string | null;
  service: string | null;
  message: string | null;
  status: "new" | "contacted" | "won" | "closed";
  created_at: string;
}
interface AdminRow {
  user_id: string;
  email: string | null;
  created_at: string;
}

type Tab = "overview" | "studio" | "institutes" | "website" | "leads" | "admins";

const STATUS_LABEL: Record<Status, string> = { pending: "Pending", approved: "Approved", paused: "Paused", rejected: "Rejected" };
const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
const fmtAgo = (iso: string | null) => {
  if (!iso) return "No activity";
  const d = (Date.now() - new Date(iso).getTime()) / 86_400_000;
  return d < 1 ? "Today" : d < 2 ? "Yesterday" : `${Math.floor(d)} days ago`;
};
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/* ───────────── Sign-in ───────────── */

function AdminLogin({ notAdmin, onSignOut }: { notAdmin: boolean; onSignOut: () => void }) {
  const sb = supabaseBrowser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="login">
      <form
        className="login-card"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
          setBusy(false);
          if (error) setErr(/invalid login/i.test(error.message) ? "Email or password is incorrect." : error.message);
        }}
      >
        <img src="/brand/icon-dark.webp" alt="" width={64} height={64} className="login-icon" />
        <h1>
          <MiraWord weight={400} style={{ fontSize: 30 }} /> Admin
        </h1>
        {notAdmin ? (
          <>
            <p className="login-error">That account is not a MIRΛ administrator.</p>
            <button type="button" className="btn-s wide" onClick={onSignOut}>
              <LogOut size={15} /> Sign in with another account
            </button>
          </>
        ) : (
          <>
            <p>Control centre for the MIRΛ website, Studio and Institute Manager.</p>
            <label className="login-field">
              <Mail size={16} />
              <input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Administrator email" autoComplete="email" />
            </label>
            <label className="login-field">
              <Lock size={16} />
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
            </label>
            {err && <p className="login-error">{err}</p>}
            <button className="btn-s dark wide" disabled={busy}>
              {busy ? <Loader2 size={16} className="spin" /> : null} Sign in <ArrowRight size={16} />
            </button>
          </>
        )}
        <a href="/" className="login-back">
          ← Back to website
        </a>
      </form>
    </div>
  );
}

/* ───────────── Shared bits ───────────── */

function StatusChip({ status }: { status: Status }) {
  return <span className={`st-chip ${status}`}>{STATUS_LABEL[status]}</span>;
}

function StatusActions({ status, onSet }: { status: Status; onSet: (s: Status) => void }) {
  return (
    <div className="st-actions">
      {status !== "approved" && (
        <button className="btn-s sm dark" onClick={() => onSet("approved")}>
          <Check size={13} /> Approve
        </button>
      )}
      {status === "approved" && (
        <button className="btn-s sm" onClick={() => onSet("paused")}>
          Pause
        </button>
      )}
      {status !== "pending" && status !== "approved" && (
        <button className="btn-s sm" onClick={() => onSet("pending")}>
          Set pending
        </button>
      )}
      {status !== "rejected" && (
        <button className="btn-s sm danger" onClick={() => onSet("rejected")}>
          Reject
        </button>
      )}
    </div>
  );
}

function Filters({
  q,
  setQ,
  filter,
  setFilter,
  counts,
}: {
  q: string;
  setQ: (v: string) => void;
  filter: Status | "all";
  setFilter: (v: Status | "all") => void;
  counts: Record<Status | "all", number>;
}) {
  return (
    <div className="filters">
      <div className="seg">
        {(["all", "pending", "approved", "paused", "rejected"] as const).map((s) => (
          <button key={s} className={filter === s ? "on" : ""} onClick={() => setFilter(s)}>
            {s === "all" ? "All" : STATUS_LABEL[s]} <em>{counts[s]}</em>
          </button>
        ))}
      </div>
      <label className="search">
        <Search size={15} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" />
      </label>
    </div>
  );
}

function useFiltered<T extends { status: Status }>(rows: T[], text: (r: T) => string) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Status | "all">("all");
  const counts = useMemo(() => {
    const c = { all: rows.length, pending: 0, approved: 0, paused: 0, rejected: 0 } as Record<Status | "all", number>;
    rows.forEach((r) => (c[r.status] += 1));
    return c;
  }, [rows]);
  const list = rows.filter((r) => (filter === "all" || r.status === filter) && (!q || text(r).toLowerCase().includes(q.toLowerCase())));
  return { q, setQ, filter, setFilter, counts, list };
}

/* ───────────── Website editor ───────────── */

function WebsiteEditor({ initial, onSave }: { initial: SiteContent; onSave: (c: SiteContent) => Promise<string | null> }) {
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

/* ───────────── Console ───────────── */

function Console({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const sb = supabaseBrowser();
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studio, setStudio] = useState<StudioRow[]>([]);
  const [institutes, setInstitutes] = useState<InstituteRow[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [content, setContent] = useState<SiteContent>(defaultContent);
  const [newAdmin, setNewAdmin] = useState("");
  const [adminMsg, setAdminMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [s, i, l, a, w] = await Promise.all([
      sb.rpc("mira_admin_accounts"),
      sb.rpc("admin_institutes"),
      sb.from("mira_leads").select("*").order("created_at", { ascending: false }).limit(500),
      sb.rpc("mira_admin_list_admins"),
      sb.from("mira_site").select("data").eq("key", "site").maybeSingle(),
    ]);
    const firstErr = [s, i, l, a, w].find((r) => r.error)?.error;
    setError(firstErr ? firstErr.message : null);
    setStudio((s.data as StudioRow[]) ?? []);
    setInstitutes(((i.data as InstituteRow[]) ?? []).map((r) => ({ ...r, collected: Number(r.collected) || 0 })));
    setLeads((l.data as Lead[]) ?? []);
    setAdmins((a.data as AdminRow[]) ?? []);
    setContent(w.data ? normalizeContent((w.data as { data: unknown }).data) : defaultContent);
    setLoading(false);
  }, [sb]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStudioStatus(row: StudioRow, status: Status) {
    const note = status === "approved" ? "" : prompt(`Note shown to ${row.business_name || row.email} (optional)`, row.status_note || "") ?? null;
    if (note === null) return;
    const { error } = await sb.rpc("mira_admin_set_status", { target: row.id, new_status: status, note: note || null });
    if (error) return alert(error.message);
    setStudio((rows) => rows.map((r) => (r.id === row.id ? { ...r, status, status_note: note || null } : r)));
  }
  async function setInstituteStatus(row: InstituteRow, status: Status) {
    const note = status === "approved" ? "" : prompt(`Note shown to ${row.institute_name || row.email} (optional)`, row.status_note || "") ?? null;
    if (note === null) return;
    const { error } = await sb.rpc("admin_set_status", { target: row.id, new_status: status, note: note || null });
    if (error) return alert(error.message);
    setInstitutes((rows) => rows.map((r) => (r.id === row.id ? { ...r, status, status_note: note || null } : r)));
  }
  async function setLeadStatus(lead: Lead, status: Lead["status"]) {
    const { error } = await sb.from("mira_leads").update({ status }).eq("id", lead.id);
    if (error) return alert(error.message);
    setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, status } : l)));
  }
  async function deleteLead(lead: Lead) {
    if (!confirm(`Delete the enquiry from ${lead.name}? This can’t be undone.`)) return;
    const { error } = await sb.from("mira_leads").delete().eq("id", lead.id);
    if (error) return alert(error.message);
    setLeads((ls) => ls.filter((l) => l.id !== lead.id));
  }
  async function saveSite(c: SiteContent) {
    const { error } = await sb.from("mira_site").upsert({ key: "site", data: c, updated_at: new Date().toISOString() });
    if (error) return error.message;
    setContent(c);
    await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => {});
    return null;
  }

  const studioF = useFiltered(studio, (r) => `${r.full_name} ${r.business_name} ${r.email} ${r.phone}`);
  const instF = useFiltered(institutes, (r) => `${r.institute_name} ${r.email}`);
  const newLeads = leads.filter((l) => l.status === "new").length;
  const pendingStudio = studio.filter((r) => r.status === "pending").length;
  const pendingInst = institutes.filter((r) => r.status === "pending").length;

  const NAV: { id: Tab; label: string; icon: typeof Users; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "studio", label: "Studio users", icon: Users, badge: pendingStudio },
    { id: "institutes", label: "Institutes", icon: Building2, badge: pendingInst },
    { id: "website", label: "Website", icon: Globe },
    { id: "leads", label: "Enquiries", icon: Inbox, badge: newLeads },
    { id: "admins", label: "Administrators", icon: ShieldCheck },
  ];

  return (
    <div className="studio admin">
      <aside className="side">
        <a href="/admin" className="side-logo">
          <img src="/brand/icon-dark.webp" alt="" width={38} height={38} />
          <span>
            <MiraWord weight={500} style={{ fontSize: 17 }} />
            <small>Admin</small>
          </span>
        </a>
        <nav className="side-nav" aria-label="Admin">
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              className={tab === n.id ? "on" : ""}
              onClick={(e) => {
                e.preventDefault();
                setTab(n.id);
              }}
            >
              <n.icon size={18} strokeWidth={1.7} />
              <span>{n.label}</span>
              {!!n.badge && <em className="side-count">{n.badge}</em>}
            </a>
          ))}
        </nav>
        <div className="side-bottom">
          <a href="/" target="_blank" rel="noopener">
            <Globe size={17} strokeWidth={1.7} />
            <span>Website</span>
            <ExternalLink size={13} className="ext" />
          </a>
          <a href="/mirastudio" target="_blank" rel="noopener">
            <LayoutGrid size={17} strokeWidth={1.7} />
            <span>MIRΛ Studio</span>
            <ExternalLink size={13} className="ext" />
          </a>
          <a href="/institutemanager/admin" target="_blank" rel="noopener">
            <Building2 size={17} strokeWidth={1.7} />
            <span>Institute console</span>
            <ExternalLink size={13} className="ext" />
          </a>
          <button className="side-user" onClick={onSignOut} title="Sign out">
            <span className="side-user-av">{(session.user.email || "?").slice(0, 1).toUpperCase()}</span>
            <span className="side-user-txt">
              <b>Administrator</b>
              <small>{session.user.email}</small>
            </span>
            <LogOut size={15} />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="top">
          <div className="top-ws">
            <span className="ws-dot" /> MIRΛ Control Centre
          </div>
          <div className="top-actions">
            <button className="btn-s" onClick={load} disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
            </button>
          </div>
        </header>
        <nav className="admin-tabs" aria-label="Admin sections">
          {NAV.map((n) => (
            <button key={n.id} className={tab === n.id ? "on" : ""} onClick={() => setTab(n.id)}>
              {n.label}
              {!!n.badge && <em>{n.badge}</em>}
            </button>
          ))}
        </nav>
        {error && <div className="warn-bar">Some data couldn’t load: {error}</div>}

        <main className="content">
          <div className="page">
            {tab === "overview" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">MIRΛ Control Centre</p>
                    <h1>Everything at a glance</h1>
                  </div>
                </div>
                <div className="kpis">
                  <button className="kpi" onClick={() => setTab("studio")}>
                    <strong>{studio.length}</strong>
                    <span>Studio accounts · {pendingStudio} waiting</span>
                  </button>
                  <button className="kpi" onClick={() => setTab("institutes")}>
                    <strong>{institutes.length}</strong>
                    <span>Institutes · {pendingInst} waiting</span>
                  </button>
                  <button className="kpi" onClick={() => setTab("leads")}>
                    <strong>{newLeads}</strong>
                    <span>New enquiries</span>
                  </button>
                  <div className="kpi">
                    <strong>{inr(institutes.reduce((s, r) => s + r.collected, 0))}</strong>
                    <span>Fees collected by institutes</span>
                  </div>
                </div>
                <div className="ov-grid">
                  <section className="card">
                    <div className="card-head">
                      <h2>Waiting for approval</h2>
                    </div>
                    {pendingStudio + pendingInst === 0 ? (
                      <p className="muted pad">Nobody is waiting. 🎉</p>
                    ) : (
                      <ul className="ov-list">
                        {studio
                          .filter((r) => r.status === "pending")
                          .map((r) => (
                            <li key={r.id}>
                              <span className="tag studio">Studio</span>
                              <div>
                                <strong>{r.business_name || r.full_name || r.email}</strong>
                                <small>
                                  {r.email} · {fmtDate(r.created_at)}
                                </small>
                              </div>
                              <button className="btn-s sm dark" onClick={() => setStudioStatus(r, "approved")}>
                                Approve
                              </button>
                            </li>
                          ))}
                        {institutes
                          .filter((r) => r.status === "pending")
                          .map((r) => (
                            <li key={r.id}>
                              <span className="tag inst">Institute</span>
                              <div>
                                <strong>{r.institute_name || r.email}</strong>
                                <small>
                                  {r.email} · {fmtDate(r.created_at)}
                                </small>
                              </div>
                              <button className="btn-s sm dark" onClick={() => setInstituteStatus(r, "approved")}>
                                Approve
                              </button>
                            </li>
                          ))}
                      </ul>
                    )}
                  </section>
                  <section className="card">
                    <div className="card-head">
                      <h2>Latest enquiries</h2>
                      <button className="link-btn" onClick={() => setTab("leads")}>
                        All <ArrowRight size={13} />
                      </button>
                    </div>
                    {leads.length === 0 ? (
                      <p className="muted pad">No enquiries yet. They arrive here from the website contact form.</p>
                    ) : (
                      <ul className="ov-list">
                        {leads.slice(0, 5).map((l) => (
                          <li key={l.id}>
                            <span className={`tag lead-${l.status}`}>{l.status}</span>
                            <div>
                              <strong>
                                {l.name}
                                {l.business ? ` · ${l.business}` : ""}
                              </strong>
                              <small>
                                {l.service} · {fmtDate(l.created_at)}
                              </small>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </>
            )}

            {tab === "studio" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">MIRΛ Studio</p>
                    <h1>Studio users</h1>
                  </div>
                </div>
                <p className="lead-note">
                  People who create an account at <b>/mirastudio</b> wait here until you approve them. Approving or pausing takes effect immediately, even if
                  they have Studio open.
                </p>
                <Filters {...studioF} />
                <div className="tbl">
                  {studioF.list.length === 0 && <p className="muted pad-lg">No accounts match.</p>}
                  {studioF.list.map((r) => (
                    <div className="tbl-row" key={r.id}>
                      <div className="tbl-main">
                        <strong>{r.business_name || r.full_name || "—"}</strong>
                        <span>
                          {r.full_name ? `${r.full_name} · ` : ""}
                          {r.email}
                          {r.phone ? ` · ${r.phone}` : ""}
                        </span>
                        {r.status_note && <small className="note">Note: {r.status_note}</small>}
                      </div>
                      <div className="tbl-stats">
                        <span>
                          <b>{r.clients}</b> clients
                        </span>
                        <span>
                          <b>{r.posts}</b> posts
                        </span>
                        <span>Joined {fmtDate(r.created_at)}</span>
                        <span>{fmtAgo(r.last_activity)}</span>
                      </div>
                      <StatusChip status={r.status} />
                      <StatusActions status={r.status} onSet={(s) => setStudioStatus(r, s)} />
                    </div>
                  ))}
                </div>
              </>
            )}

            {tab === "institutes" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">Institute Manager</p>
                    <h1>Institutes</h1>
                  </div>
                  <a className="btn-s" href="/institutemanager/admin" target="_blank" rel="noopener">
                    Full institute console <ArrowUpRight size={14} />
                  </a>
                </div>
                <p className="lead-note">Same accounts and controls as the Institute Manager administrator console. Records and fees are never changed from here.</p>
                <Filters {...instF} />
                <div className="tbl">
                  {instF.list.length === 0 && <p className="muted pad-lg">No institutes match.</p>}
                  {instF.list.map((r) => (
                    <div className="tbl-row" key={r.id}>
                      <div className="tbl-main">
                        <strong>{r.institute_name || "—"}</strong>
                        <span>{r.email}</span>
                        {r.status_note && <small className="note">Note: {r.status_note}</small>}
                      </div>
                      <div className="tbl-stats">
                        <span>
                          <b>{r.students}</b> students
                        </span>
                        <span>
                          <b>{r.payments}</b> receipts
                        </span>
                        <span>
                          <b>{inr(r.collected)}</b> collected
                        </span>
                        <span>{fmtAgo(r.last_activity)}</span>
                      </div>
                      <StatusChip status={r.status} />
                      <StatusActions status={r.status} onSet={(s) => setInstituteStatus(r, s)} />
                    </div>
                  ))}
                </div>
              </>
            )}

            {tab === "website" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">miramedia.vercel.app</p>
                    <h1>Website content</h1>
                  </div>
                  <a className="btn-s" href="/" target="_blank" rel="noopener">
                    View website <ArrowUpRight size={14} />
                  </a>
                </div>
                <WebsiteEditor initial={content} onSave={saveSite} />
              </>
            )}

            {tab === "leads" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">From the website</p>
                    <h1>Enquiries</h1>
                  </div>
                </div>
                <div className="tbl">
                  {leads.length === 0 && <p className="muted pad-lg">No enquiries yet.</p>}
                  {leads.map((l) => (
                    <div className="tbl-row lead" key={l.id}>
                      <div className="tbl-main">
                        <strong>
                          {l.name}
                          {l.business ? ` · ${l.business}` : ""}
                        </strong>
                        <span>
                          {l.service} · {new Date(l.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                        </span>
                        {l.message && <p className="lead-msg">{l.message}</p>}
                      </div>
                      <div className="lead-contact">
                        {l.phone && (
                          <>
                            <a className="btn-s sm" href={`tel:${l.phone.replace(/\s/g, "")}`}>
                              Call {l.phone}
                            </a>
                            <a className="btn-s sm" href={`https://wa.me/${l.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                              WhatsApp
                            </a>
                          </>
                        )}
                      </div>
                      <select className="inp sel" value={l.status} onChange={(e) => setLeadStatus(l, e.target.value as Lead["status"])}>
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="won">Won</option>
                        <option value="closed">Closed</option>
                      </select>
                      <button className="icon-btn" aria-label="Delete enquiry" onClick={() => deleteLead(l)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {tab === "admins" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">Access</p>
                    <h1>Administrators</h1>
                  </div>
                </div>
                <p className="lead-note">
                  Administrators can open this panel and the Institute Manager console. The person needs an account first (Studio or Institute sign-up).
                </p>
                <section className="card pad-lg narrow-card">
                  <ul className="admin-list">
                    {admins.map((a) => (
                      <li key={a.user_id}>
                        <span className="side-user-av">{(a.email || "?").slice(0, 1).toUpperCase()}</span>
                        <div>
                          <strong>{a.email}</strong>
                          <small>Since {fmtDate(a.created_at)}</small>
                        </div>
                        {a.user_id === session.user.id ? (
                          <span className="pill-ok">You</span>
                        ) : (
                          <button
                            className="icon-btn"
                            aria-label={`Remove ${a.email}`}
                            onClick={async () => {
                              if (!confirm(`Remove ${a.email} as an administrator?`)) return;
                              const { data, error } = await sb.rpc("mira_admin_remove_admin", { p_user: a.user_id });
                              if (error || data !== "ok") return alert(error?.message || String(data));
                              setAdmins((xs) => xs.filter((x) => x.user_id !== a.user_id));
                            }}
                          >
                            <X size={15} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  <form
                    className="add-admin"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setAdminMsg("");
                      const { data, error } = await sb.rpc("mira_admin_add_admin", { p_email: newAdmin });
                      if (error) return setAdminMsg(error.message);
                      if (data !== "ok") return setAdminMsg(String(data));
                      setNewAdmin("");
                      load();
                    }}
                  >
                    <input className="inp" type="email" required value={newAdmin} onChange={(e) => setNewAdmin(e.target.value)} placeholder="Email of an existing account" />
                    <button className="btn-s dark">
                      <Plus size={14} /> Add administrator
                    </button>
                  </form>
                  {adminMsg && <p className="login-error">{adminMsg}</p>}
                </section>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const sb = supabaseBrowser();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  useEffect(() => {
    if (!session) {
      setIsAdmin(undefined);
      return;
    }
    sb.rpc("is_superadmin").then(({ data }) => setIsAdmin(data === true));
  }, [sb, session]);

  const signOut = useCallback(async () => {
    await sb.auth.signOut();
  }, [sb]);

  if (session === undefined || (session && isAdmin === undefined)) {
    return (
      <div className="login">
        <Loader2 className="spin" size={22} />
      </div>
    );
  }
  if (!session || !isAdmin) return <AdminLogin notAdmin={!!session && isAdmin === false} onSignOut={signOut} />;
  return <Console session={session} onSignOut={signOut} />;
}
