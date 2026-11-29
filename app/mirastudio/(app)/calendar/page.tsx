"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { formatMeta, fmtTime, sameDay } from "@/lib/studio/meta";
import { PageHead } from "@/components/studio/ui";
import { useDialogs } from "@/components/ui/dialogs";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ymd(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export default function CalendarPage() {
  const { state, dispatch } = useStudio();
  const { toast } = useDialogs();
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [clientFilter, setClientFilter] = useState("all");
  const today = new Date();

  const days = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells = Math.ceil((offset + daysInMonth) / 7) * 7;
    return Array.from({ length: cells }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const posts = state.posts.filter((p) => p.scheduledAt && (clientFilter === "all" || p.clientId === clientFilter));
  const client = (id: string) => state.clients.find((c) => c.id === id);
  const unscheduled = state.posts.filter((p) => !p.scheduledAt && (clientFilter === "all" || p.clientId === clientFilter));

  return (
    <div className="page">
      <PageHead
        eyebrow="Content calendar"
        title={cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        actions={
          <>
            <select className="inp sel" value={clientFilter} onChange={(e) => setClientFilter(e.target.value)}>
              <option value="all">All clients</option>
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="seg slim">
              <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label="Previous month">
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}>Today</button>
              <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label="Next month">
                <ChevronRight size={16} />
              </button>
            </div>
          </>
        }
      />

      <div className="cal">
        {DOW.map((d) => (
          <div className="cal-dow" key={d}>
            {d}
          </div>
        ))}
        {days.map((d) => {
          const items = posts
            .filter((p) => sameDay(new Date(p.scheduledAt!), d))
            .sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!));
          const out = d.getMonth() !== cursor.getMonth();
          const isToday = sameDay(d, today);
          return (
            <div
              key={d.toISOString()}
              className={`cal-cell ${out ? "out" : ""} ${isToday ? "today" : ""} ${dragOver === ymd(d) ? "drop" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(ymd(d));
              }}
              onDragLeave={() => setDragOver((v) => (v === ymd(d) ? null : v))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = e.dataTransfer.getData("text/mira-post");
                const post = state.posts.find((p) => p.id === id);
                if (!post || !post.scheduledAt) return;
                const old = new Date(post.scheduledAt);
                const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), old.getHours(), old.getMinutes());
                if (next.getTime() < Date.now()) return toast("You can’t move a post into the past.", "err");
                dispatch({ type: "update_post", id, patch: { scheduledAt: next.toISOString() } });
                toast(`Moved to ${next.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}`);
              }}
            >
              <div className="cal-date">
                <span>{d.getDate()}</span>
                <Link href={`/mirastudio/compose?date=${ymd(d)}`} className="cal-add" aria-label="Add post">
                  <Plus size={13} />
                </Link>
              </div>
              <div className="cal-items">
                {items.slice(0, 4).map((p) => (
                  <Link
                    href={`/mirastudio/compose?id=${p.id}`}
                    key={p.id}
                    className={`cal-item st-${p.status}`}
                    draggable={p.status !== "published" && p.status !== "publishing"}
                    onDragStart={(e) => e.dataTransfer.setData("text/mira-post", p.id)}
                    style={{ borderLeftColor: client(p.clientId)?.color }}
                    title={`${client(p.clientId)?.name} — ${p.title}`}
                  >
                    <span className="cal-time">{fmtTime(p.scheduledAt!)}</span>
                    <span className="cal-title">{p.title}</span>
                    <span className="cal-fmt" style={{ color: formatMeta[p.format].color }}>
                      {formatMeta[p.format].label}
                    </span>
                  </Link>
                ))}
                {items.length > 4 && <span className="cal-more">+{items.length - 4} more</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="cal-legend">
        <span>
          <i className="lg scheduled" /> Scheduled
        </span>
        <span>
          <i className="lg needs_approval" /> Needs approval
        </span>
        <span>
          <i className="lg published" /> Published
        </span>
        <span>
          <i className="lg draft" /> Draft
        </span>
      </div>

      {unscheduled.length > 0 && (
        <section className="card" style={{ marginTop: 24 }}>
          <div className="card-head">
            <h2>Unscheduled drafts</h2>
            <span className="muted small">{unscheduled.length}</span>
          </div>
          <div className="chips-wrap">
            {unscheduled.map((p) => (
              <Link key={p.id} href={`/mirastudio/compose?id=${p.id}`} className="draft-chip" style={{ borderLeftColor: client(p.clientId)?.color }}>
                {p.title} <small>{client(p.clientId)?.name}</small>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
