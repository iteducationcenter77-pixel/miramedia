"use client";

import { useEffect, useRef, useState } from "react";
import { Download, LogOut, RotateCcw, Trash2, Upload } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { emptyState, seedState } from "@/lib/studio/seed";
import type { StudioState } from "@/lib/studio/types";
import { PageHead } from "@/components/studio/ui";
import { useAuth } from "@/components/studio/Auth";
import { useDialogs } from "@/components/ui/dialogs";

export default function SettingsPage() {
  const { state, dispatch } = useStudio();
  const { account, signOut } = useAuth();
  const { confirm, toast } = useDialogs();
  const [agentMode, setAgentMode] = useState<string>("…");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/agent")
      .then((r) => r.json())
      .then((d) => setAgentMode(d.mode === "claude" ? `Claude (${d.model})` : "Offline mode — add ANTHROPIC_API_KEY to enable Claude"))
      .catch(() => setAgentMode("Unavailable"));
  }, []);

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mira-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importData(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text()) as StudioState;
      if (parsed.version !== 1 || !Array.isArray(parsed.clients) || !Array.isArray(parsed.posts)) throw new Error();
      if (await confirm({ title: "Restore this backup?", body: "Your current workspace will be replaced with the backup.", confirmLabel: "Restore", danger: true })) {
        dispatch({ type: "replace_state", state: parsed });
        toast("Backup restored");
      }
    } catch {
      toast("That file isn’t a MIRΛ Studio backup.", "err");
    }
  }

  return (
    <div className="page narrow">
      <PageHead eyebrow="Settings" title="Workspace" />

      <section className="card pad-lg settings">
        <label className="lbl">Workspace name</label>
        <input className="inp" defaultValue={state.workspace} onBlur={(e) => e.target.value.trim() && dispatch({ type: "set_workspace", name: e.target.value.trim() })} />

        <div className="set-row">
          <div>
            <strong>MIRΛ Agent</strong>
            <span>{agentMode}</span>
          </div>
        </div>
        <div className="set-row">
          <div>
            <strong>Live publishing</strong>
            <span>
              Not connected yet. Posts are planned, approved and scheduled here; automatic posting to Instagram, Facebook, LinkedIn and
              YouTube switches on once the platform developer apps are approved and their keys are added to the deployment.
            </span>
          </div>
          <span className="pill-muted">Planning mode</span>
        </div>
        <div className="set-row">
          <div>
            <strong>Where data is saved</strong>
            <span>In the MIRΛ cloud (Supabase). Sign in on any device to continue where you left off. Only your account can see this workspace.</span>
          </div>
        </div>
      </section>

      <section className="card pad-lg settings">
        <h2 className="set-h">Data</h2>
        <div className="set-actions">
          <button className="btn-s" onClick={exportData}>
            <Download size={15} /> Export backup
          </button>
          <button className="btn-s" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Import backup
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => importData(e.target.files)} />
          <button className="btn-s" onClick={async () => (await confirm({ title: "Load sample data?", body: "Sample brands and posts replace what’s in your workspace now.", confirmLabel: "Load samples", danger: true })) && dispatch({ type: "replace_state", state: seedState() })}>
            <RotateCcw size={15} /> Load sample data
          </button>
          <button
            className="btn-s danger"
            onClick={async () => (await confirm({ title: "Start fresh?", body: "Every brand, post and file in this workspace is deleted. Export a backup first — this can’t be undone.", confirmLabel: "Delete everything", danger: true })) && dispatch({ type: "replace_state", state: emptyState(state.workspace) })}
          >
            <Trash2 size={15} /> Start fresh
          </button>
        </div>
      </section>

      <section className="card pad-lg settings">
        <h2 className="set-h">Account</h2>
        <div className="set-row" style={{ marginTop: 0, borderTop: 0, paddingTop: 0 }}>
          <div>
            <strong>{account.full_name || account.business_name || account.email}</strong>
            <span>
              {account.email}
              {account.business_name ? ` · ${account.business_name}` : ""}
            </span>
          </div>
          <span className="pill-ok">Verified</span>
        </div>
        <button className="btn-s" onClick={signOut}>
          <LogOut size={15} /> Sign out
        </button>
      </section>
    </div>
  );
}
