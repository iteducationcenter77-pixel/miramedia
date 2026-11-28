"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { MiraWord } from "@/components/brand";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/studio-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !data.ok) {
      setError(data.error ?? "Couldn’t sign in.");
      return;
    }
    const next = params.get("next");
    router.replace(next && next.startsWith("/mirastudio") ? next : "/mirastudio");
    router.refresh();
  }

  return (
    <form className="login-card" onSubmit={submit}>
      <img src="/brand/icon-dark.webp" alt="" width={64} height={64} className="login-icon" />
      <h1>
        <MiraWord weight={400} style={{ fontSize: 30 }} /> Studio
      </h1>
      <p>Enter the team passcode to open the workspace.</p>
      <label className="login-field">
        <Lock size={16} />
        <input
          type="password"
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Team passcode"
          autoComplete="current-password"
        />
      </label>
      {error && <p className="login-error">{error}</p>}
      <button className="btn-s dark wide" disabled={busy || !code}>
        {busy ? "Checking…" : "Enter studio"} <ArrowRight size={16} />
      </button>
      <a href="/" className="login-back">
        ← Back to website
      </a>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="login">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
