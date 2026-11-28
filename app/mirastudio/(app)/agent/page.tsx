"use client";

import { AgentChat } from "@/components/studio/Agent";
import { MiraWord } from "@/components/brand";

export default function AgentPage() {
  return (
    <div className="page agent-page">
      <div className="agent-page-head">
        <img src="/brand/icon-dark.webp" alt="" width={56} height={56} />
        <div>
          <h1>
            <MiraWord weight={400} style={{ fontSize: 28 }} /> Agent
          </h1>
          <p>Tell me in simple words. I’ll write, plan, schedule and organise it for you.</p>
        </div>
      </div>
      <div className="agent-page-chat">
        <AgentChat autoFocus />
      </div>
    </div>
  );
}
