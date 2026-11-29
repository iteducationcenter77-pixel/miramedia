"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { supabaseAdmin as supabaseBrowser } from "@/lib/supabase";
import { formatMeta, platformMeta, statusMeta } from "@/lib/studio/meta";
import type { Client, Format, Platform, PostStatus } from "@/lib/studio/types";
import { addMonths, makeLogic, monthOf, thisMonth, type ImData } from "./institute";

export type Status = "pending" | "approved" | "paused" | "rejected";
export const STATUS_LABEL: Record<Status, string> = { pending: "Waiting", approved: "Active", paused: "Paused", rejected: "Rejected" };

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const fmtAgo = (iso?: string | null) => {
  if (!iso) return "No activity yet";
  const d = (Date.now() - new Date(iso).getTime()) / 86_400_000;
  return d < 1 ? "Active today" : d < 2 ? "Active yesterday" : `Active ${Math.floor(d)} days ago`;
};
const monthName = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short" });

export function StatusChip({ status }: { status: Status }) {
  return <span className={`st-chip ${status}`}>{STATUS_LABEL[status]}</span>;
}

export function StatusActions({ status, onSet }: { status: Status; onSet: (s: Status) => void }) {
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
      {(status === "paused" || status === "rejected") && (
        <button className="btn-s sm" onClick={() => onSet("pending")}>
          Move to waiting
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

function Drawer({ title, sub, onClose, children }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <>
      <div className="scrim light" style={{ zIndex: 70 }} onClick={onClose} />
      <aside className="drawer open detail-drawer" role="dialog" aria-label={title}>
        <div className="drawer-head">
          <div>
            <strong>{title}</strong>
            {sub && <small>{sub}</small>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="detail-body">{children}</div>
      </aside>
    </>
  );
}

/* ───────────── Studio account ───────────── */

export interface StudioRow {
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

interface StudioData {
  clients: Client[];
  posts: { id: string; clientId: string; title: string; format: Format; status: PostStatus; scheduledAt: string | null; platforms: Platform[]; createdBy: string; media: string[] }[];
  media: number;
  social: { id: string; client_id: string | null; platform: "facebook" | "instagram" | "linkedin"; name: string | null; username: string | null; avatar_url: string | null; status: string }[];
  published: number;
  failed: number;
  activity: { id: string; text: string; by: string; at: string }[];
}

export function StudioDetail({ row, onClose, onSet }: { row: StudioRow; onClose: () => void; onSet: (s: Status) => void }) {
  const [data, setData] = useState<StudioData | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    supabaseBrowser()
      .rpc("mira_admin_account_data", { target: row.id })
      .then(({ data, error }) => (error ? setErr(error.message) : setData(data as StudioData)));
  }, [row.id]);

  const now = Date.now();
  const upcoming = (data?.posts ?? [])
    .filter((p) => p.scheduledAt && +new Date(p.scheduledAt) >= now)
    .sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!));
  const byStatus = (s: PostStatus) => (data?.posts ?? []).filter((p) => p.status === s).length;
  const brand = (id: string) => data?.clients.find((c) => c.id === id)?.name ?? "";

  return (
    <Drawer title={row.business_name || row.full_name || row.email || "Studio account"} sub={`MIRΛ Studio account · joined ${fmtDate(row.created_at)}`} onClose={onClose}>
      <div className="d-status">
        <StatusChip status={row.status} />
        <StatusActions status={row.status} onSet={onSet} />
      </div>
      {row.status_note && <p className="d-note">Note shown to the user: “{row.status_note}”</p>}
      <dl className="d-facts">
        <div>
          <dt>Name</dt>
          <dd>{row.full_name || "—"}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{row.email ? <a href={`mailto:${row.email}`}>{row.email}</a> : "—"}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>
            {row.phone ? (
              <>
                <a href={`tel:${row.phone.replace(/\s/g, "")}`}>{row.phone}</a> ·{" "}
                <a href={`https://wa.me/${row.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
        <div>
          <dt>Last activity</dt>
          <dd>{fmtAgo(row.last_activity)}</dd>
        </div>
      </dl>

      {err && <p className="login-error">{err}</p>}
      {!data && !err && (
        <p className="muted">
          <Loader2 size={14} className="spin" /> Loading workspace…
        </p>
      )}
      {data && (
        <>
          <div className="d-kpis">
            <div>
              <b>{data.clients.length}</b>
              <span>Brands</span>
            </div>
            <div>
              <b>{(data.social ?? []).filter((a) => a.status === "connected").length}</b>
              <span>Connected social accounts</span>
            </div>
            <div>
              <b>{byStatus("scheduled")}</b>
              <span>Scheduled</span>
            </div>
            <div>
              <b>{data.published ?? 0}</b>
              <span>Published{data.failed ? ` · ${data.failed} failed` : ""}</span>
            </div>
          </div>

          <h4 className="d-h">Brands they manage</h4>
          {data.clients.length === 0 ? (
            <p className="muted small">No brands added yet.</p>
          ) : (
            <ul className="d-list">
              {data.clients.map((c) => (
                <li key={c.id}>
                  <span className="c-avatar" style={{ width: 30, height: 30, background: c.color, fontSize: 11 }}>
                    {c.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <strong>{c.name}</strong>
                    <small>{c.industry}</small>
                  </div>
                  <span className="pf-stack">
                    {(data.social ?? [])
                      .filter((a) => a.client_id === c.id)
                      .map((a) => (
                        <span key={a.id} className="pf-dot" title={`${platformMeta[a.platform]?.label} · ${a.username ? "@" + a.username : a.name} · ${a.status}`} style={{ width: 20, height: 20, background: platformMeta[a.platform]?.color, fontSize: 8 }}>
                          {platformMeta[a.platform]?.short}
                        </span>
                      ))}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <h4 className="d-h">Coming up</h4>
          {upcoming.length === 0 ? (
            <p className="muted small">Nothing scheduled.</p>
          ) : (
            <ul className="d-list">
              {upcoming.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <div>
                    <strong>{p.title}</strong>
                    <small>
                      {brand(p.clientId)} · {fmtDate(p.scheduledAt)}
                    </small>
                  </div>
                  <span className="badge-s" style={{ color: formatMeta[p.format]?.color, background: formatMeta[p.format]?.bg }}>
                    {formatMeta[p.format]?.label}
                  </span>
                  <span className="badge-s" style={{ color: statusMeta[p.status]?.color, background: statusMeta[p.status]?.bg }}>
                    {statusMeta[p.status]?.label}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <h4 className="d-h">Recent activity</h4>
          {data.activity.length === 0 ? (
            <p className="muted small">No activity yet.</p>
          ) : (
            <ul className="activity">
              {data.activity.map((a) => (
                <li key={a.id}>
                  <span className={`act-dot ${a.by}`} />
                  <div>
                    <p>{a.text}</p>
                    <small>
                      {a.by === "agent" ? "MIRΛ Agent" : "User"} · {fmtDate(a.at)}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Drawer>
  );
}

/* ───────────── Institute ───────────── */

export interface InstituteRow {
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

export function InstituteDetail({ row, onClose, onSet }: { row: InstituteRow; onClose: () => void; onSet: (s: Status) => void }) {
  const [data, setData] = useState<ImData | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    supabaseBrowser()
      .rpc("admin_institute_data", { target: row.id })
      .then(({ data, error }) => (error ? setErr(error.message) : setData(data as ImData)));
  }, [row.id]);

  const view = useMemo(() => {
    if (!data) return null;
    const L = makeLogic(data);
    const month = thisMonth();
    const active = data.students.filter((s) => (s.status || "active") === "active");
    const withDues = data.students
      .map((s) => ({ s, d: L.dues(s) }))
      .filter((x) => x.d.total > 0)
      .sort((a, b) => b.d.total - a.d.total);
    const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5)).map((m) => ({ m, v: L.collectedIn(m) }));
    const course = (id?: string) => data.courses.find((c) => c.id === id)?.name ?? "";
    const recent = [...data.payments].sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 8);
    const student = (id?: string) => data.students.find((s) => s.id === id);
    return {
      month,
      active,
      withDues,
      totalDue: withDues.reduce((a, x) => a + x.d.total, 0),
      months,
      maxMonth: Math.max(1, ...months.map((x) => x.v)),
      collectedMonth: L.collectedIn(month),
      receiptsMonth: L.receiptsIn(month),
      expensesMonth: L.expensesIn(month),
      net: L.collectedUpTo(month) - L.expensesUpTo(month),
      course,
      recent,
      student,
    };
  }, [data]);

  const s = data?.settings ?? {};
  return (
    <Drawer title={s.name || row.institute_name || row.email || "Institute"} sub={`Institute Manager · joined ${fmtDate(row.created_at)}`} onClose={onClose}>
      <div className="d-status">
        <StatusChip status={row.status} />
        <StatusActions status={row.status} onSet={onSet} />
      </div>
      {row.status_note && <p className="d-note">Note shown to the institute: “{row.status_note}”</p>}
      <dl className="d-facts">
        <div>
          <dt>Email</dt>
          <dd>{row.email ? <a href={`mailto:${row.email}`}>{row.email}</a> : "—"}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>{s.phone ? <a href={`tel:${String(s.phone).replace(/\s/g, "")}`}>{s.phone}</a> : "—"}</dd>
        </div>
        <div>
          <dt>Address</dt>
          <dd>{s.address || "—"}</dd>
        </div>
        <div>
          <dt>Last activity</dt>
          <dd>{fmtAgo(row.last_activity)}</dd>
        </div>
      </dl>

      {err && <p className="login-error">{err}</p>}
      {!view && !err && (
        <p className="muted">
          <Loader2 size={14} className="spin" /> Loading institute records…
        </p>
      )}
      {view && data && (
        <>
          <div className="d-kpis">
            <div>
              <b>{view.active.length}</b>
              <span>Active students</span>
            </div>
            <div>
              <b>{inr(view.collectedMonth)}</b>
              <span>
                Collected in {monthName(view.month)} · {view.receiptsMonth} receipts
              </span>
            </div>
            <div>
              <b>{inr(view.totalDue)}</b>
              <span>Pending dues · {view.withDues.length} students</span>
            </div>
            <div>
              <b>{inr(view.net)}</b>
              <span>Net balance till date</span>
            </div>
          </div>

          <h4 className="d-h">Collection · last 6 months</h4>
          <div className="mini-bars">
            {view.months.map((x) => (
              <div key={x.m}>
                <span className="mb-v">{x.v ? inr(x.v) : "—"}</span>
                <div className="mb-track">
                  <i style={{ height: `${(x.v / view.maxMonth) * 100}%` }} className={x.m === view.month ? "now" : ""} />
                </div>
                <small>{monthName(x.m)}</small>
              </div>
            ))}
          </div>

          <h4 className="d-h">Highest pending dues</h4>
          {view.withDues.length === 0 ? (
            <p className="muted small">No pending dues. 🎉</p>
          ) : (
            <ul className="d-list">
              {view.withDues.slice(0, 8).map(({ s: st, d }) => (
                <li key={st.id}>
                  <div>
                    <strong>{st.name}</strong>
                    <small>
                      {st.code ? `${st.code} · ` : ""}
                      {view.course(st.courseId)} · {d.months} month{d.months === 1 ? "" : "s"}
                    </small>
                  </div>
                  <b className="money">{inr(d.total)}</b>
                </li>
              ))}
            </ul>
          )}

          <h4 className="d-h">Courses</h4>
          {data.courses.length === 0 ? (
            <p className="muted small">No courses yet.</p>
          ) : (
            <ul className="d-list">
              {data.courses.map((c) => (
                <li key={c.id}>
                  <div>
                    <strong>{c.name}</strong>
                    <small>{view.active.filter((st) => st.courseId === c.id).length} active students</small>
                  </div>
                  <b className="money">{inr(Number(c.monthlyFee) || 0)}/mo</b>
                </li>
              ))}
            </ul>
          )}

          <h4 className="d-h">Latest receipts</h4>
          {view.recent.length === 0 ? (
            <p className="muted small">No receipts yet.</p>
          ) : (
            <ul className="d-list">
              {view.recent.map((p) => (
                <li key={p.id}>
                  <div>
                    <strong>{view.student(p.studentId)?.name || "Student"}</strong>
                    <small>
                      {p.receiptNo ? `${p.receiptNo} · ` : ""}
                      {fmtDate(p.date)}
                      {p.mode ? ` · ${p.mode}` : ""}
                    </small>
                  </div>
                  <b className="money">{inr(Number(p.total) || 0)}</b>
                </li>
              ))}
            </ul>
          )}
          <p className="muted small" style={{ marginTop: 16 }}>
            Read-only view. Only the institute can change its students, fees and attendance. Expenses this month: {inr(view.expensesMonth)} · {data.batches.length} batches ·{" "}
            {data.students.length} students in total · last record {monthOf(view.recent[0]?.date) || "—"}.
          </p>
        </>
      )}
    </Drawer>
  );
}
