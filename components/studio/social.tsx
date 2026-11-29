"use client";

import type { SocialAccount } from "@/lib/studio/types";
import { PlatformDot } from "./ui";

export const SOCIAL_LABEL: Record<SocialAccount["platform"], string> = {
  facebook: "Facebook Page",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  tiktok: "TikTok",
  x: "X (Twitter)",
  threads: "Threads",
  gbp: "Google Business",
  pinterest: "Pinterest",
  bluesky: "Bluesky",
};

export function AccountAvatar({ acc, size = 38 }: { acc: SocialAccount; size?: number }) {
  const label = acc.name || acc.username || "?";
  return (
    <span className="acc-av" style={{ width: size, height: size }}>
      {acc.avatar_url ? <img src={acc.avatar_url} alt="" referrerPolicy="no-referrer" /> : <b style={{ fontSize: size * 0.38 }}>{label.slice(0, 1).toUpperCase()}</b>}
      <span className="acc-av-pf">
        <PlatformDot platform={acc.platform} size={Math.max(16, size * 0.42)} />
      </span>
    </span>
  );
}

export function accountLabel(acc: SocialAccount) {
  if (acc.platform === "instagram" && acc.username) return `@${acc.username}`;
  return acc.name || acc.username || SOCIAL_LABEL[acc.platform];
}
