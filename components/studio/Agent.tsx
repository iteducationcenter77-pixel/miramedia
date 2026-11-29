"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import type { AgentMessage, AgentResponse, SocialAccount, StudioAction, StudioState } from "@/lib/studio/types";
import type { Snapshot } from "@/lib/agent/executor";
import { fmtDateTime } from "@/lib/studio/meta";
import { useAuth } from "./Auth";

type ChatItem = AgentMessage & { id: string; steps?: string[]; mode?: AgentResponse["mode"]; notice?: string; error?: boolean };

const CHAT_KEY = "mira-agent-chat-v1";

const SUGGESTIONS = [
  "Schedule a reel for Luma Skin tomorrow 6:30pm about our new serum",
  "Plan next week for MIRΛ Agency",
  "What’s scheduled this week?",
  "Add client Green Leaf Bakery, a home bakery in Guwahati",
  "Approve everything for MIRΛ Agency",
];

export function buildSnapshot(state: StudioState, social: SocialAccount[] = []): Snapshot {
  return {
    now: new Date().toISOString(),
    tzOffset: new Date().getTimezoneOffset(),
    workspace: state.workspace,
    clients: state.clients.map((c) => ({
      id: c.id,
      name: c.name,
      industry: c.industry,
      notes: c.notes,
      accounts: social
        .filter((a) => a.client_id === c.id)
        .map((a) => ({ platform: a.platform, handle: a.platform === "instagram" && a.username ? `@${a.username}` : a.name || a.username || a.platform, status: a.status })),
    })),
    posts: [...state.posts]
      .sort((a, b) => (b.scheduledAt ?? b.createdAt).localeCompare(a.scheduledAt ?? a.createdAt))
      .slice(0, 80)
      .map((p) => ({ id: p.id, clientId: p.clientId, title: p.title, format: p.format, platforms: p.platforms, status: p.status, scheduledAt: p.scheduledAt })),
  };
}

function describe(a: StudioAction, state: StudioState): string | null {
  const cname = (id: string) => state.clients.find((c) => c.id === id)?.name ?? "";
  switch (a.type) {
    case "create_post":
      return `${a.post.status === "scheduled" ? "Scheduled" : a.post.status === "needs_approval" ? "Planned" : "Drafted"} ${a.post.format} “${a.post.title}”${
        a.post.clientId ? ` · ${cname(a.post.clientId) || "new client"}` : ""
      }${a.post.scheduledAt ? ` · ${fmtDateTime(a.post.scheduledAt)}` : ""}`;
    case "update_post":
      return `Updated “${state.posts.find((p) => p.id === a.id)?.title ?? "post"}”`;
    case "delete_post":
      return `Deleted “${state.posts.find((p) => p.id === a.id)?.title ?? "post"}”`;
    case "add_client":
      return `Added client ${a.client.name}`;
    case "navigate":
      return null;
    default:
      return null;
  }
}

export function AgentChat({ compact = false, autoFocus = false }: { compact?: boolean; autoFocus?: boolean }) {
  const { state, apply, social } = useStudio();
  const { session } = useAuth();
  const [items, setItems] = useState<ChatItem[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<AgentResponse["mode"] | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CHAT_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    fetch("/api/agent")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setMode(d.mode))
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify(items.slice(-40)));
    } catch {}
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [items]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const userItem: ChatItem = { id: crypto.randomUUID(), role: "user", content };
    const next = [...items, userItem];
    setItems(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          messages: next.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content })),
          snapshot: buildSnapshot(state, social),
        }),
      });
      if (res.status === 401) throw new Error("Your session expired — please sign in again.");
      if (!res.ok) throw new Error("The agent couldn’t respond. Please try again.");
      const data = (await res.json()) as AgentResponse;
      const steps = data.actions.map((a) => describe(a, state)).filter(Boolean) as string[];
      apply(data.actions, "agent");
      setMode(data.mode);
      setItems((cur) => [...cur, { id: crypto.randomUUID(), role: "assistant", content: data.reply, steps, mode: data.mode, notice: data.notice }]);
    } catch (e) {
      setItems((cur) => [
        ...cur,
        { id: crypto.randomUUID(), role: "assistant", content: e instanceof Error ? e.message : "Something went wrong.", error: true },
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className={`agent ${compact ? "compact" : ""}`}>
      <div className="agent-list" ref={listRef}>
        {items.length === 0 ? (
          <div className="agent-hello">
            <span className="agent-orb">
              <Sparkles size={22} />
            </span>
            <h3>What should we get done?</h3>
            <p>Talk to me like a teammate. I’ll write, plan and schedule it in the studio.</p>
            <div className="agent-sugs">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          items.map((m) => (
            <div key={m.id} className={`msg ${m.role} ${m.error ? "err" : ""}`}>
              {m.role === "assistant" && (
                <span className="msg-av">
                  <Sparkles size={13} />
                </span>
              )}
              <div className="msg-body">
                <p>{m.content}</p>
                {m.steps && m.steps.length > 0 && (
                  <ul className="msg-steps">
                    {m.steps.map((s, i) => (
                      <li key={i}>
                        <Check size={13} /> {s}
                      </li>
                    ))}
                  </ul>
                )}
                {m.notice && <small className="msg-notice">{m.notice}</small>}
              </div>
            </div>
          ))
        )}
        {busy && (
          <div className="msg assistant">
            <span className="msg-av">
              <Sparkles size={13} />
            </span>
            <div className="msg-body typing">
              <Loader2 size={14} className="spin" /> Working on it…
            </div>
          </div>
        )}
      </div>

      <form
        className="agent-input"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          placeholder="Ask MIRΛ Agent — e.g. “5 reels for Luma next week”"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
        />
        <button type="submit" className="send" disabled={!input.trim() || busy} aria-label="Send">
          <ArrowUp size={18} />
        </button>
      </form>
      <div className="agent-foot">
        <span className={`mode ${mode ?? ""}`}>
          <i /> {mode === "claude" ? "Powered by Claude" : mode === "offline" ? "Offline mode" : "Connecting…"}
        </span>
        {items.length > 0 && (
          <button className="link-btn" onClick={() => setItems([])}>
            <RotateCcw size={12} /> New chat
          </button>
        )}
      </div>
    </div>
  );
}
