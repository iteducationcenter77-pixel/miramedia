import type { Format, Platform, PostStatus } from "./types";

export const platformMeta: Record<Platform, { label: string; short: string; color: string; limit: number }> = {
  instagram: { label: "Instagram", short: "IG", color: "#C13584", limit: 2200 },
  facebook: { label: "Facebook", short: "FB", color: "#1877F2", limit: 63206 },
  linkedin: { label: "LinkedIn", short: "IN", color: "#0A66C2", limit: 3000 },
  youtube: { label: "YouTube", short: "YT", color: "#FF0033", limit: 5000 },
  threads: { label: "Threads", short: "TH", color: "#111111", limit: 500 },
  x: { label: "X", short: "X", color: "#111111", limit: 280 },
  gbp: { label: "Google Business", short: "GB", color: "#34A853", limit: 1500 },
  tiktok: { label: "TikTok", short: "TT", color: "#111111", limit: 2200 },
  pinterest: { label: "Pinterest", short: "P", color: "#E60023", limit: 500 },
  bluesky: { label: "Bluesky", short: "BS", color: "#1185FE", limit: 300 },
};

export const formatMeta: Record<Format, { label: string; color: string; bg: string }> = {
  post: { label: "Post", color: "#a3410b", bg: "rgba(232,100,30,.14)" },
  reel: { label: "Reel", color: "#6B1E2E", bg: "rgba(107,30,46,.12)" },
  story: { label: "Story", color: "#7c5a07", bg: "rgba(200,150,30,.18)" },
  carousel: { label: "Carousel", color: "#1e5f80", bg: "rgba(124,195,230,.25)" },
  video: { label: "Video", color: "#2B2B2B", bg: "rgba(43,43,43,.1)" },
};

export const statusMeta: Record<PostStatus, { label: string; color: string; bg: string }> = {
  draft: { label: "Draft", color: "#4a4845", bg: "#efe9e0" },
  needs_approval: { label: "Needs approval", color: "#7c5a07", bg: "rgba(200,150,30,.18)" },
  scheduled: { label: "Scheduled", color: "#1e5f80", bg: "rgba(124,195,230,.25)" },
  publishing: { label: "Publishing…", color: "#4338ca", bg: "rgba(79,70,229,.12)" },
  published: { label: "Published", color: "#1f6b3a", bg: "rgba(52,168,83,.14)" },
  failed: { label: "Failed", color: "#9b1c2e", bg: "rgba(155,28,46,.1)" },
};

export const clientColors = ["#6B1E2E", "#E8641E", "#C8961E", "#7CC3E6", "#2B2B2B", "#8C6E54", "#4F6D5A", "#6E5A8C"];

export function uid(prefix = "id") {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}

export function fmtDateTime(iso: string | null, opts: Intl.DateTimeFormatOptions = {}) {
  if (!iso) return "Not scheduled";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    ...opts,
  });
}

export function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}
