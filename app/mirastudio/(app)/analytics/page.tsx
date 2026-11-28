"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { FORMATS, PLATFORMS, STATUSES } from "@/lib/studio/types";
import { formatMeta, platformMeta, statusMeta } from "@/lib/studio/meta";
import { PageHead } from "@/components/studio/ui";

function startOfWeek(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

export default function AnalyticsPage() {
  const { state } = useStudio();
  const [clientId, setClientId] = useState("all");
  const posts = state.posts.filter((p) => clientId === "all" || p.clientId === clientId);

  const weeks = useMemo(() => {
    const base = startOfWeek(new Date());
    return Array.from({ length: 8 }, (_, i) => {
      const s = new Date(base);
      s.setDate(base.getDate() + (i - 3) * 7);
      const e = new Date(s);
      e.setDate(s.getDate() + 7);
      const count = posts.filter((p) => p.scheduledAt && +new Date(p.scheduledAt) >= +s && +new Date(p.scheduledAt) < +e).length;
      return { label: s.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), count, current: i === 3 };
    });
  }, [posts]);
  const maxW = Math.max(1, ...weeks.map((w) => w.count));

  const byFormat = FORMATS.map((f) => ({ key: f, n: posts.filter((p) => p.format === f).length }));
  const byPlatform = PLATFORMS.map((pl) => ({ key: pl, n: posts.filter((p) => p.platforms.includes(pl)).length })).filter((x) => x.n > 0);
  const byStatus = STATUSES.map((s) => ({ key: s, n: posts.filter((p) => p.status === s).length }));
  const total = posts.length || 1;
  const byAgent = posts.filter((p) => p.createdBy === "agent").length;
  const maxP = Math.max(1, ...byPlatform.map((x) => x.n));

  const perClient = state.clients.map((c) => ({
    c,
    n: state.posts.filter((p) => p.clientId === c.id).length,
    up: state.posts.filter((p) => p.clientId === c.id && p.scheduledAt && +new Date(p.scheduledAt) > Date.now()).length,
  }));

  return (
    <div className="page">
      <PageHead
        eyebrow="Analytics"
        title="Content performance"
        actions={
          <select className="inp sel" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="all">All clients</option>
            {state.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        }
      />

      <div className="info-bar">
        <Info size={16} />
        <p>
          These numbers come from the work planned in MIRΛ Studio. Reach, engagement and follower growth appear here once live platform
          connections (Meta Graph API, LinkedIn, YouTube) are enabled for the workspace.
        </p>
      </div>

      <div className="kpis">
        <div className="kpi">
          <strong>{posts.length}</strong>
          <span>Total pieces of content</span>
        </div>
        <div className="kpi">
          <strong>{posts.filter((p) => p.status === "published").length}</strong>
          <span>Published</span>
        </div>
        <div className="kpi">
          <strong>{posts.filter((p) => p.status === "scheduled").length}</strong>
          <span>Scheduled</span>
        </div>
        <div className="kpi">
          <strong>{Math.round((byAgent / total) * 100)}%</strong>
          <span>Created by MIRΛ Agent</span>
        </div>
      </div>

      <div className="an-grid">
        <section className="card pad-lg span2">
          <div className="card-head flat">
            <h2>Publishing cadence</h2>
            <span className="muted small">Posts per week</span>
          </div>
          <div className="bars">
            {weeks.map((w) => (
              <div className="bar-col" key={w.label}>
                <span className="bar-n">{w.count}</span>
                <div className="bar-track">
                  <div className={`bar ${w.current ? "now" : ""}`} style={{ height: `${(w.count / maxW) * 100}%` }} />
                </div>
                <small>{w.current ? "This week" : w.label}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="card pad-lg">
          <div className="card-head flat">
            <h2>Pipeline</h2>
          </div>
          <div className="stack-bar">
            {byStatus.map((s) =>
              s.n ? <span key={s.key} style={{ width: `${(s.n / total) * 100}%`, background: statusMeta[s.key].color }} title={statusMeta[s.key].label} /> : null,
            )}
          </div>
          <ul className="legend-list">
            {byStatus.map((s) => (
              <li key={s.key}>
                <i style={{ background: statusMeta[s.key].color }} />
                {statusMeta[s.key].label}
                <b>{s.n}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="card pad-lg">
          <div className="card-head flat">
            <h2>Format mix</h2>
          </div>
          <ul className="legend-list">
            {byFormat.map((f) => (
              <li key={f.key}>
                <i style={{ background: formatMeta[f.key].color }} />
                {formatMeta[f.key].label}
                <span className="mini-track">
                  <span style={{ width: `${(f.n / total) * 100}%`, background: formatMeta[f.key].color }} />
                </span>
                <b>{f.n}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="card pad-lg">
          <div className="card-head flat">
            <h2>By platform</h2>
          </div>
          <ul className="legend-list">
            {byPlatform.length === 0 && <li className="muted">No posts yet</li>}
            {byPlatform.map((p) => (
              <li key={p.key}>
                <i style={{ background: platformMeta[p.key].color }} />
                {platformMeta[p.key].label}
                <span className="mini-track">
                  <span style={{ width: `${(p.n / maxP) * 100}%`, background: "var(--black)" }} />
                </span>
                <b>{p.n}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="card pad-lg">
          <div className="card-head flat">
            <h2>By client</h2>
          </div>
          <ul className="legend-list">
            {perClient.map(({ c, n, up }) => (
              <li key={c.id}>
                <i style={{ background: c.color }} />
                {c.name}
                <small className="muted">{up} upcoming</small>
                <b>{n}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
