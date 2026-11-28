"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Images,
  LayoutGrid,
  ListChecks,
  Menu,
  PenSquare,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { StudioProvider, useStudio } from "@/lib/studio/store";
import { MiraWord } from "@/components/brand";
import { AgentChat } from "./Agent";

const NAV = [
  { href: "/mirastudio", label: "Dashboard", icon: LayoutGrid },
  { href: "/mirastudio/compose", label: "Compose", icon: PenSquare },
  { href: "/mirastudio/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/mirastudio/posts", label: "Posts & queue", icon: ListChecks },
  { href: "/mirastudio/clients", label: "Clients", icon: Users },
  { href: "/mirastudio/library", label: "Media library", icon: Images },
  { href: "/mirastudio/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/mirastudio/agent", label: "MIRΛ Agent", icon: Sparkles },
];

function isActive(path: string, href: string) {
  return href === "/mirastudio" ? path === href : path.startsWith(href);
}

function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { state, ready, storageWarning } = useStudio();
  const [agentOpen, setAgentOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const approvals = state.posts.filter((p) => p.status === "needs_approval").length;

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAgentOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onAgentPage = path.startsWith("/mirastudio/agent");

  return (
    <div className={`studio ${menuOpen ? "menu-open" : ""}`}>
      <aside className="side">
        <Link href="/mirastudio" className="side-logo">
          <img src="/brand/icon-dark.webp" alt="" width={38} height={38} />
          <span>
            <MiraWord weight={500} style={{ fontSize: 17 }} />
            <small>Studio</small>
          </span>
        </Link>
        <Link href="/mirastudio/compose" className="side-new">
          <Plus size={16} /> New post
        </Link>
        <nav className="side-nav" aria-label="Studio">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={isActive(path, n.href) ? "on" : ""}>
              <n.icon size={18} strokeWidth={1.7} />
              <span>{n.label}</span>
              {n.href === "/mirastudio/posts" && approvals > 0 && <em className="side-count">{approvals}</em>}
            </Link>
          ))}
        </nav>
        <div className="side-bottom">
          <Link href="/mirastudio/settings" className={path.startsWith("/mirastudio/settings") ? "on" : ""}>
            <Settings size={18} strokeWidth={1.7} />
            <span>Settings</span>
          </Link>
          <a href="/" className="side-site">
            ← Agency website
          </a>
        </div>
      </aside>

      <div className="main">
        <header className="top">
          <button className="icon-btn menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="top-ws">
            <span className="ws-dot" />
            {state.workspace}
          </div>
          <div className="top-actions">
            {!onAgentPage && (
              <button className="agent-trigger" onClick={() => setAgentOpen(true)}>
                <Sparkles size={15} />
                <span>Ask MIRΛ Agent</span>
                <kbd>Ctrl K</kbd>
              </button>
            )}
            <Link href="/mirastudio/compose" className="btn-s dark">
              <Plus size={15} /> <span>Create</span>
            </Link>
          </div>
        </header>
        {storageWarning && <div className="warn-bar">{storageWarning}</div>}
        <main className="content">{ready ? children : <div className="page-loader" />}</main>
      </div>

      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}

      {!onAgentPage && (
        <>
          <button className={`agent-fab ${agentOpen || path === "/mirastudio" ? "hide" : ""}`} onClick={() => setAgentOpen(true)} aria-label="Open MIRΛ Agent">
            <Sparkles size={22} />
          </button>
          <div className={`drawer ${agentOpen ? "open" : ""}`} aria-hidden={!agentOpen}>
            <div className="drawer-head">
              <div>
                <strong>
                  <MiraWord weight={600} style={{ fontSize: 15 }} /> Agent
                </strong>
                <small>Say it simply. I’ll do the work.</small>
              </div>
              <button className="icon-btn" onClick={() => setAgentOpen(false)} aria-label="Close agent">
                <X size={18} />
              </button>
            </div>
            {agentOpen && <AgentChat compact autoFocus />}
          </div>
          {agentOpen && <div className="scrim light" onClick={() => setAgentOpen(false)} />}
        </>
      )}
    </div>
  );
}

export function StudioShell({ children }: { children: React.ReactNode }) {
  return (
    <StudioProvider>
      <Frame>{children}</Frame>
    </StudioProvider>
  );
}
