"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { Client, Format, Platform, PostStatus } from "@/lib/studio/types";
import { formatMeta, initials, platformMeta, statusMeta } from "@/lib/studio/meta";

export function PlatformDot({ platform, size = 22 }: { platform: Platform; size?: number }) {
  const m = platformMeta[platform];
  return (
    <span
      className="pf-dot"
      title={m.label}
      style={{ width: size, height: size, background: m.color, fontSize: size * 0.4 }}
    >
      {m.short}
    </span>
  );
}

export function PlatformStack({ platforms, size = 22 }: { platforms: Platform[]; size?: number }) {
  return (
    <span className="pf-stack">
      {platforms.map((p) => (
        <PlatformDot key={p} platform={p} size={size} />
      ))}
    </span>
  );
}

export function StatusBadge({ status }: { status: PostStatus }) {
  const m = statusMeta[status];
  return (
    <span className="badge-s" style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

export function FormatBadge({ format }: { format: Format }) {
  const m = formatMeta[format];
  return (
    <span className="badge-s" style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

export function ClientAvatar({ client, size = 34 }: { client?: Client; size?: number }) {
  if (!client) return <span className="c-avatar" style={{ width: size, height: size }} />;
  return (
    <span className="c-avatar" style={{ width: size, height: size, background: client.color, fontSize: size * 0.36 }} title={client.name}>
      {initials(client.name.replace(/Λ/g, "A"))}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  width = 520,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">{icon}</span>
      <h4>{title}</h4>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function PageHead({ eyebrow, title, actions }: { eyebrow?: string; title: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
