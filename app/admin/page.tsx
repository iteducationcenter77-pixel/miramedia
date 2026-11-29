"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Globe,
  Inbox,
  KeyRound,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Plug,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { supabaseAdmin as supabaseBrowser } from "@/lib/supabase";
import { defaultContent, normalizeContent, type SiteContent } from "@/lib/site";
import { MiraWord } from "@/components/brand";
import {
  InstituteDetail,
  STATUS_LABEL,
  StatusActions,
  StatusChip,
  StudioDetail,
  fmtAgo,
  fmtDate,
  inr,
  type InstituteRow,
  type Status,
  type StudioRow,
} from "./details";
import { WebsiteEditor } from "./website";
import { Integrations } from "./integrations";
import { BlogAdmin } from "./blog";
import { DialogProvider, useDialogs } from "@/components/ui/dialogs";

const COMPANY_EMAIL = "miramedia.in@gmail.com";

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

type Tab = "overview" | "studio" | "institutes" | "integrations" | "website" | "blog" | "leads" | "account";

/* ───────────── Sign in / first-time setup ───────────── */

function AdminAuth({ recovery, notAdmin, session, onDone }: { recovery: boolean; notAdmin: boolean; session: Session | null; onDone: () => void }) {
  const sb = supabaseBrowser();
  const [mode, setMode] = useState<"in" | "setup" | "forgot">("in");
  const [email, setEmail] = useState(COMPANY_EMAIL);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const home = typeof window !== "undefined" ? `${window.location.origin}/admin` : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (recovery) {
        const { error } = await sb.auth.updateUser({ password });
        if (error) throw error;
        onDone();
      } else if (mode === "in") {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else if (mode === "setup") {
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: home, data: { app: "mira_admin" } } });
        if (error) throw error;
        // Supabase returns no identities when the email is already registered.
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setMsg({ ok: false, text: "This email already has a password. Sign in, or use “Forgot password”." });
        } else {
          setMsg({ ok: true, text: `Verification email sent to ${email}. Open it and click the link — then sign in here.` });
        }
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: home });
        if (error) throw error;
        setMsg({ ok: true, text: "A password reset link is on its way to that inbox." });
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : "Something went wrong.";
      setMsg({ ok: false, text: /invalid login/i.test(text) ? "Email or password is incorrect." : /not confirmed/i.test(text) ? "Verify the email first — open the link we sent you." : text });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <img src="/brand/icon-dark.webp" alt="" width={64} height={64} className="login-icon" />
        <h1>
          <MiraWord weight={400} style={{ fontSize: 30 }} /> Admin
        </h1>
        {notAdmin && session ? (
          <>
            <p className="login-error">{session.user.email} doesn’t have access to MIRΛ Admin.</p>
            <button type="button" className="btn-s wide" onClick={() => sb.auth.signOut()}>
              <LogOut size={15} /> Sign out
            </button>
          </>
        ) : recovery ? (
          <>
            <p>Choose a new password for MIRΛ Admin.</p>
            <label className="login-field">
              <Lock size={16} />
              <input type="password" required minLength={8} autoFocus value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (8+ characters)" autoComplete="new-password" />
            </label>
            {msg && <p className={msg.ok ? "login-ok" : "login-error"}>{msg.text}</p>}
            <button className="btn-s dark wide" disabled={busy}>
              {busy && <Loader2 size={16} className="spin" />} Save password
            </button>
          </>
        ) : (
          <>
            <p>
              {mode === "setup"
                ? "First-time setup: create the password for the MIRΛ company account. We’ll send a verification link to the company inbox."
                : mode === "forgot"
                  ? "We’ll email a reset link to the company inbox."
                  : "MIRΛ company control centre."}
            </p>
            <label className="login-field">
              <Mail size={16} />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Company email" autoComplete="email" />
            </label>
            {mode !== "forgot" && (
              <label className="login-field">
                <Lock size={16} />
                <input
                  type="password"
                  required
                  autoFocus
                  minLength={mode === "setup" ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "setup" ? "Create a password (8+ characters)" : "Password"}
                  autoComplete={mode === "setup" ? "new-password" : "current-password"}
                />
              </label>
            )}
            {msg && <p className={msg.ok ? "login-ok" : "login-error"}>{msg.text}</p>}
            <button className="btn-s dark wide" disabled={busy}>
              {busy && <Loader2 size={16} className="spin" />}
              {mode === "in" ? "Sign in" : mode === "setup" ? "Create password" : "Send reset link"} <ArrowRight size={16} />
            </button>
            <div className="auth-links">
              {mode !== "in" && (
                <button type="button" className="link-btn" onClick={() => (setMode("in"), setMsg(null))}>
                  Back to sign in
                </button>
              )}
              {mode === "in" && (
                <>
                  <button type="button" className="link-btn" onClick={() => (setMode("forgot"), setMsg(null))}>
                    Forgot password?
                  </button>
                  <button type="button" className="link-btn" onClick={() => (setMode("setup"), setMsg(null))}>
                    <KeyRound size={13} /> First-time setup
                  </button>
                </>
              )}
            </div>
          </>
        )}
        <a href="/" className="login-back">
          ← Back to website
        </a>
      </form>
    </div>
  );
}

/* ───────────── Lists ───────────── */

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

function Filters({ q, setQ, filter, setFilter, counts }: ReturnType<typeof useFiltered<{ status: Status }>>) {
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
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone" />
      </label>
    </div>
  );
}

/* ───────────── Console ───────────── */

function Console({ session }: { session: Session }) {
  const sb = supabaseBrowser();
  const { confirm, prompt, toast } = useDialogs();
  const [tab, setTabRaw] = useState<Tab>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const setTab = (t: Tab) => {
    setTabRaw(t);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studio, setStudio] = useState<StudioRow[]>([]);
  const [institutes, setInstitutes] = useState<InstituteRow[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [content, setContent] = useState<SiteContent>(defaultContent);
  const [openStudio, setOpenStudio] = useState<string | null>(null);
  const [openInst, setOpenInst] = useState<string | null>(null);
  const [pw, setPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [s, i, l, w] = await Promise.all([
      sb.rpc("mira_admin_accounts"),
      sb.rpc("admin_institutes"),
      sb.from("mira_leads").select("*").order("created_at", { ascending: false }).limit(500),
      sb.from("mira_site").select("data").eq("key", "site").maybeSingle(),
    ]);
    const firstErr = [s, i, l, w].find((r) => r.error)?.error;
    setError(firstErr ? firstErr.message : null);
    setStudio((s.data as StudioRow[]) ?? []);
    setInstitutes(((i.data as InstituteRow[]) ?? []).map((r) => ({ ...r, collected: Number(r.collected) || 0 })));
    setLeads((l.data as Lead[]) ?? []);
    setContent(w.data ? normalizeContent((w.data as { data: unknown }).data) : defaultContent);
    setLoading(false);
  }, [sb]);

  useEffect(() => {
    load();
  }, [load]);

  function askNote(who: string, status: Status, current: string | null) {
    const verb = status === "paused" ? "Pause" : status === "rejected" ? "Reject" : "Move to waiting";
    return prompt({
      title: `${verb} ${who}?`,
      body: status === "paused" ? "Access stops immediately. Their data is kept." : status === "rejected" ? "They won’t be able to use their account. Their data is kept." : "They’ll see the waiting-for-approval screen again.",
      label: "Note shown to them (optional)",
      initial: current ?? "",
      placeholder: "e.g. Payment pending — call us on WhatsApp",
      confirmLabel: verb,
      danger: status !== "pending",
    });
  }

  async function setStudioStatus(row: StudioRow, status: Status) {
    const who = row.business_name || row.full_name || row.email || "this account";
    const note = status === "approved" ? "" : await askNote(who, status, row.status_note);
    if (note === null) return;
    const { error } = await sb.rpc("mira_admin_set_status", { target: row.id, new_status: status, note: note || null });
    if (error) return toast(error.message, "err");
    toast(`${who} · ${STATUS_LABEL[status].toLowerCase()}`);
    setStudio((rows) => rows.map((r) => (r.id === row.id ? { ...r, status, status_note: note || null } : r)));
  }
  async function setInstituteStatus(row: InstituteRow, status: Status) {
    const who = row.institute_name || row.email || "this institute";
    const note = status === "approved" ? "" : await askNote(who, status, row.status_note);
    if (note === null) return;
    const { error } = await sb.rpc("admin_set_status", { target: row.id, new_status: status, note: note || null });
    if (error) return toast(error.message, "err");
    toast(`${who} · ${STATUS_LABEL[status].toLowerCase()}`);
    setInstitutes((rows) => rows.map((r) => (r.id === row.id ? { ...r, status, status_note: note || null } : r)));
  }
  async function setLeadStatus(lead: Lead, status: Lead["status"]) {
    const { error } = await sb.from("mira_leads").update({ status }).eq("id", lead.id);
    if (error) return toast(error.message, "err");
    setLeads((ls) => ls.map((l) => (l.id === lead.id ? { ...l, status } : l)));
  }
  async function deleteLead(lead: Lead) {
    if (!(await confirm({ title: `Delete the enquiry from ${lead.name}?`, body: "This can’t be undone.", confirmLabel: "Delete", danger: true }))) return;
    const { error } = await sb.from("mira_leads").delete().eq("id", lead.id);
    if (error) return toast(error.message, "err");
    toast("Enquiry deleted");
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
  const recentJoins = [
    ...studio.map((r) => ({ kind: "studio" as const, id: r.id, name: r.business_name || r.full_name || r.email || "", email: r.email, at: r.created_at, status: r.status })),
    ...institutes.map((r) => ({ kind: "inst" as const, id: r.id, name: r.institute_name || r.email || "", email: r.email, at: r.created_at, status: r.status })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);
  const studioRow = studio.find((r) => r.id === openStudio);
  const instRow = institutes.find((r) => r.id === openInst);

  const NAV: { id: Tab; label: string; icon: typeof Users; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "studio", label: "Studio accounts", icon: Users, badge: pendingStudio },
    { id: "institutes", label: "Institutes", icon: Building2, badge: pendingInst },
    { id: "integrations", label: "Integrations", icon: Plug },
    { id: "leads", label: "Enquiries", icon: Inbox, badge: newLeads },
    { id: "website", label: "Website", icon: Globe },
    { id: "blog", label: "Blog", icon: Newspaper },
    { id: "account", label: "Admin account", icon: KeyRound },
  ];

  return (
    <div className={`studio admin ${menuOpen ? "menu-open" : ""}`}>
      <aside className="side">
        <div className="side-logo">
          <img src="/brand/icon-dark.webp" alt="" width={38} height={38} />
          <span>
            <MiraWord weight={500} style={{ fontSize: 17 }} />
            <small>Admin</small>
          </span>
        </div>
        <nav className="side-nav" aria-label="Admin">
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              data-tip={n.label}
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
          <button className="side-user" onClick={() => sb.auth.signOut()} title="Sign out">
            <span className="side-user-av">M</span>
            <span className="side-user-txt">
              <b>MIRΛ Admin</b>
              <small>{session.user.email}</small>
            </span>
            <LogOut size={15} />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="top">
          <button className="icon-btn menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="top-ws">
            <span className="ws-dot" /> MIRΛ Control Centre
          </div>
          <div className="top-actions">
            <button className="btn-s" onClick={load} disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
            </button>
          </div>
        </header>
        {error && <div className="warn-bar">Some data couldn’t load: {error}</div>}

        <main className="content">
          <div className="page">
            {tab === "overview" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
                    <h1>MIRΛ at a glance</h1>
                  </div>
                </div>
                <div className="kpis">
                  <button className="kpi" onClick={() => setTab("studio")}>
                    <strong>{studio.filter((r) => r.status === "approved").length}</strong>
                    <span>
                      Active Studio accounts · {pendingStudio} waiting
                    </span>
                  </button>
                  <button className="kpi" onClick={() => setTab("institutes")}>
                    <strong>{institutes.filter((r) => r.status === "approved").length}</strong>
                    <span>Active institutes · {pendingInst} waiting</span>
                  </button>
                  <button className="kpi" onClick={() => setTab("institutes")}>
                    <strong>{institutes.reduce((s, r) => s + r.students, 0)}</strong>
                    <span>Students across institutes</span>
                  </button>
                  <button className="kpi" onClick={() => setTab("leads")}>
                    <strong>{newLeads}</strong>
                    <span>New website enquiries</span>
                  </button>
                </div>
                <div className="ov-grid">
                  <section className="card">
                    <div className="card-head">
                      <h2>Waiting for your approval</h2>
                    </div>
                    {pendingStudio + pendingInst === 0 ? (
                      <p className="muted pad">Nobody is waiting.</p>
                    ) : (
                      <ul className="ov-list">
                        {studio
                          .filter((r) => r.status === "pending")
                          .map((r) => (
                            <li key={r.id}>
                              <span className="tag t-studio">Studio</span>
                              <button className="ov-open" onClick={() => setOpenStudio(r.id)}>
                                <strong>{r.business_name || r.full_name || r.email}</strong>
                                <small>
                                  {r.email} · {fmtDate(r.created_at)}
                                </small>
                              </button>
                              <button className="btn-s sm dark" onClick={() => setStudioStatus(r, "approved")}>
                                Approve
                              </button>
                            </li>
                          ))}
                        {institutes
                          .filter((r) => r.status === "pending")
                          .map((r) => (
                            <li key={r.id}>
                              <span className="tag t-inst">Institute</span>
                              <button className="ov-open" onClick={() => setOpenInst(r.id)}>
                                <strong>{r.institute_name || r.email}</strong>
                                <small>
                                  {r.email} · {fmtDate(r.created_at)}
                                </small>
                              </button>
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
                      <h2>Newest customers</h2>
                    </div>
                    {recentJoins.length === 0 ? (
                      <p className="muted pad">No customers yet.</p>
                    ) : (
                      <ul className="ov-list">
                        {recentJoins.map((j) => (
                          <li key={`${j.kind}-${j.id}`}>
                            <span className={`tag ${j.kind === "studio" ? "t-studio" : "t-inst"}`}>{j.kind === "studio" ? "Studio" : "Institute"}</span>
                            <button className="ov-open" onClick={() => (j.kind === "studio" ? setOpenStudio(j.id) : setOpenInst(j.id))}>
                              <strong>{j.name}</strong>
                              <small>Joined {fmtDate(j.at)}</small>
                            </button>
                            <StatusChip status={j.status} />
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
                  <section className="card">
                    <div className="card-head">
                      <h2>Institute fees collected</h2>
                    </div>
                    <p className="big-num">{inr(institutes.reduce((s, r) => s + r.collected, 0))}</p>
                    <p className="muted small">
                      Total recorded by all institutes · {institutes.reduce((s, r) => s + r.payments, 0)} receipts
                    </p>
                  </section>
                </div>
              </>
            )}

            {tab === "studio" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">Platform customers</p>
                    <h1>Studio accounts</h1>
                  </div>
                </div>
                <p className="lead-note">
                  Everyone who signed up to run their digital marketing on MIRΛ Studio. New accounts wait here until you approve them. Approving or pausing
                  takes effect immediately. Open an account to see its brands, posts and activity.
                </p>
                <Filters {...studioF} />
                <div className="tbl">
                  {studioF.list.length === 0 && <p className="muted pad-lg">No accounts here yet.</p>}
                  {studioF.list.map((r) => (
                    <div className="tbl-row" key={r.id}>
                      <button className="tbl-main tbl-open" onClick={() => setOpenStudio(r.id)}>
                        <strong>{r.business_name || r.full_name || "—"}</strong>
                        <span>
                          {r.full_name ? `${r.full_name} · ` : ""}
                          {r.email}
                          {r.phone ? ` · ${r.phone}` : ""}
                        </span>
                        {r.status_note && <small className="note">Note: {r.status_note}</small>}
                      </button>
                      <div className="tbl-stats">
                        <span>
                          <b>{r.clients}</b> brands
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
                    <p className="eyebrow">Institute Manager customers</p>
                    <h1>Institutes</h1>
                  </div>
                </div>
                <p className="lead-note">
                  Every institute using the Institute Manager. Approve, pause or reject access here. Open an institute to see its students, fee collection
                  and pending dues (read-only).
                </p>
                <Filters {...instF} />
                <div className="tbl">
                  {instF.list.length === 0 && <p className="muted pad-lg">No institutes here yet.</p>}
                  {instF.list.map((r) => (
                    <div className="tbl-row" key={r.id}>
                      <button className="tbl-main tbl-open" onClick={() => setOpenInst(r.id)}>
                        <strong>{r.institute_name || "—"}</strong>
                        <span>{r.email}</span>
                        {r.status_note && <small className="note">Note: {r.status_note}</small>}
                      </button>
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

            {tab === "integrations" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">MIRΛ Studio publishing</p>
                    <h1>Social media integrations</h1>
                  </div>
                </div>
                <Integrations />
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

            {tab === "blog" && <BlogAdmin />}

            {tab === "account" && (
              <>
                <div className="page-head">
                  <div>
                    <p className="eyebrow">Security</p>
                    <h1>Admin account</h1>
                  </div>
                </div>
                <section className="card pad-lg narrow-card">
                  <div className="set-row" style={{ marginTop: 0, borderTop: 0, paddingTop: 0 }}>
                    <div>
                      <strong>Signed in as</strong>
                      <span>{session.user.email}</span>
                    </div>
                    <span className="pill-ok">Administrator</span>
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setPwMsg(null);
                      const { error } = await sb.auth.updateUser({ password: pw });
                      setPwMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Password changed." });
                      if (!error) setPw("");
                    }}
                  >
                    <label className="lbl">Change password</label>
                    <div className="add-admin">
                      <input className="inp" type="password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password (8+ characters)" autoComplete="new-password" />
                      <button className="btn-s dark">Update password</button>
                    </div>
                    {pwMsg && <p className={pwMsg.ok ? "login-ok" : "login-error"} style={{ marginTop: 10 }}>{pwMsg.text}</p>}
                  </form>
                  <button className="btn-s" style={{ marginTop: 18 }} onClick={() => sb.auth.signOut()}>
                    <LogOut size={15} /> Sign out
                  </button>
                </section>
              </>
            )}
          </div>
        </main>
      </div>

      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}
      {studioRow && (
        <StudioDetail
          row={studioRow}
          onClose={() => setOpenStudio(null)}
          onSet={(s) => setStudioStatus(studioRow, s)}
        />
      )}
      {instRow && (
        <InstituteDetail
          row={instRow}
          onClose={() => setOpenInst(null)}
          onSet={(s) => setInstituteStatus(instRow, s)}
        />
      )}
    </div>
  );
}

export default function AdminPage() {
  const sb = supabaseBrowser();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  useEffect(() => {
    if (!session) {
      setIsAdmin(undefined);
      return;
    }
    sb.rpc("is_superadmin").then(({ data }) => setIsAdmin(data === true));
  }, [sb, session]);

  if (session === undefined || (session && isAdmin === undefined && !recovery)) {
    return (
      <div className="login">
        <Loader2 className="spin" size={22} />
      </div>
    );
  }
  if (!session || recovery || !isAdmin) {
    return <AdminAuth recovery={recovery && !!session} notAdmin={!!session && isAdmin === false && !recovery} session={session ?? null} onDone={() => setRecovery(false)} />;
  }
  return (
    <DialogProvider>
      <Console session={session} />
    </DialogProvider>
  );
}
