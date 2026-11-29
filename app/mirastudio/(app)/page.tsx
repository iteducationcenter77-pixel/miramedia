"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, FileEdit, Link2, Sparkles } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { fmtDateTime } from "@/lib/studio/meta";
import { AgentChat } from "@/components/studio/Agent";
import { ClientAvatar, FormatBadge, PageHead, PlatformStack, StatusBadge } from "@/components/studio/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const { state, ready, dispatch, social } = useStudio();
  const now = Date.now();
  const week = now + 7 * 86_400_000;
  const upcoming = state.posts
    .filter((p) => p.scheduledAt && +new Date(p.scheduledAt) >= now && p.status !== "published")
    .sort((a, b) => +new Date(a.scheduledAt!) - +new Date(b.scheduledAt!));
  const approvals = state.posts.filter((p) => p.status === "needs_approval");
  const drafts = state.posts.filter((p) => p.status === "draft");
  const thisWeek = upcoming.filter((p) => +new Date(p.scheduledAt!) <= week);
  const accounts = social.filter((a) => a.status === "connected");
  const client = (id: string) => state.clients.find((c) => c.id === id);

  const kpis = [
    { label: "Going out this week", value: thisWeek.length, icon: CalendarClock, href: "/mirastudio/calendar" },
    { label: "Waiting for approval", value: approvals.length, icon: CheckCircle2, href: "/mirastudio/posts?status=needs_approval" },
    { label: "Drafts in progress", value: drafts.length, icon: FileEdit, href: "/mirastudio/posts?status=draft" },
    { label: "Connected accounts", value: accounts.length, icon: Link2, href: "/mirastudio/accounts" },
  ];

  return (
    <div className={`page ${ready ? "" : "loading"}`}>
      <PageHead
        eyebrow={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        title={`${greeting()}.`}
        actions={
          <Link href="/mirastudio/compose" className="btn-s dark">
            Create content <ArrowRight size={15} />
          </Link>
        }
      />

      <div className="kpis">
        {kpis.map((k) => (
          <Link href={k.href} className="kpi" key={k.label}>
            <span className="kpi-icon">
              <k.icon size={18} strokeWidth={1.7} />
            </span>
            <strong>{k.value}</strong>
            <span>{k.label}</span>
          </Link>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <h2>Up next</h2>
            <Link href="/mirastudio/calendar" className="link-btn">
              Calendar <ArrowRight size={13} />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="muted pad">Nothing scheduled yet — ask the agent to plan your week.</p>
          ) : (
            <ul className="queue">
              {upcoming.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link href={`/mirastudio/compose?id=${p.id}`} className="queue-row">
                    <div className="queue-when">
                      <strong>{new Date(p.scheduledAt!).toLocaleDateString("en-IN", { day: "numeric" })}</strong>
                      <small>{new Date(p.scheduledAt!).toLocaleDateString("en-IN", { month: "short" })}</small>
                    </div>
                    {p.media[0] ? <img src={p.media[0]} alt="" className="queue-thumb" /> : <span className="queue-thumb blank" />}
                    <div className="queue-main">
                      <strong>{p.title}</strong>
                      <span>
                        {client(p.clientId)?.name} · {fmtDateTime(p.scheduledAt, { weekday: undefined, day: undefined, month: undefined })}
                      </span>
                    </div>
                    <div className="queue-meta">
                      <FormatBadge format={p.format} />
                      <StatusBadge status={p.status} />
                      <PlatformStack platforms={p.platforms} size={20} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card agent-card">
          <div className="card-head">
            <h2>
              <Sparkles size={16} /> MIRΛ Agent
            </h2>
          </div>
          <AgentChat compact />
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Needs your approval</h2>
            <span className="muted small">{approvals.length} item{approvals.length === 1 ? "" : "s"}</span>
          </div>
          {approvals.length === 0 ? (
            <p className="muted pad">All clear. Nothing waiting on you.</p>
          ) : (
            <ul className="approvals">
              {approvals.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <ClientAvatar client={client(p.clientId)} size={30} />
                  <div>
                    <strong>{p.title}</strong>
                    <span>
                      {p.format} · {fmtDateTime(p.scheduledAt)}
                    </span>
                  </div>
                  <button
                    className="btn-s"
                    onClick={() => dispatch({ type: "update_post", id: p.id, patch: { status: p.scheduledAt ? "scheduled" : "draft" } })}
                  >
                    Approve
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Brands</h2>
            <Link href="/mirastudio/clients" className="link-btn">
              Manage <ArrowRight size={13} />
            </Link>
          </div>
          <ul className="client-mini">
            {state.clients.map((c) => {
              const count = state.posts.filter((p) => p.clientId === c.id && p.scheduledAt && +new Date(p.scheduledAt) >= now).length;
              return (
                <li key={c.id}>
                  <ClientAvatar client={c} size={32} />
                  <div>
                    <strong>{c.name}</strong>
                    <span>{c.industry}</span>
                  </div>
                  <PlatformStack platforms={social.filter((a) => a.client_id === c.id).map((a) => a.platform)} size={18} />
                  <em>{count} upcoming</em>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Recent activity</h2>
          </div>
          <ul className="activity">
            {state.activity.slice(0, 7).map((a) => (
              <li key={a.id}>
                <span className={`act-dot ${a.by}`} />
                <div>
                  <p>{a.text}</p>
                  <small>
                    {a.by === "agent" ? "MIRΛ Agent" : "Team"} · {new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
