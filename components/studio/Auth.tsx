"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ArrowRight, Clock, Loader2, Lock, LogOut, Mail, RefreshCw, ShieldAlert } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase";
import { MiraWord } from "@/components/brand";

export interface StudioAccount {
  id: string;
  email: string | null;
  full_name: string | null;
  business_name: string | null;
  phone: string | null;
  workspace: string;
  status: "pending" | "approved" | "paused" | "rejected";
  status_note: string | null;
}

type AuthCtx = { session: Session; account: StudioAccount; signOut: () => Promise<void> };
const AuthContext = createContext<AuthCtx | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside StudioAuthGate");
  return ctx;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="login">
      <div className="login-card">
        <img src="/brand/icon-dark.webp" alt="" width={64} height={64} className="login-icon" />
        <h1>
          <MiraWord weight={400} style={{ fontSize: 30 }} /> Studio
        </h1>
        {children}
        <a href="/" className="login-back">
          ← Back to website
        </a>
      </div>
    </div>
  );
}

function AuthForms({ recovery, onRecovered }: { recovery: boolean; onRecovered: () => void }) {
  const sb = supabaseBrowser();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [f, setF] = useState({ email: "", password: "", name: "", business: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const home = typeof window !== "undefined" ? `${window.location.origin}/mirastudio` : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (recovery) {
        const { error } = await sb.auth.updateUser({ password: f.password });
        if (error) throw error;
        onRecovered();
      } else if (mode === "in") {
        const { error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
        if (error) throw error;
      } else if (mode === "up") {
        const { data, error } = await sb.auth.signUp({
          email: f.email.trim(),
          password: f.password,
          options: {
            emailRedirectTo: home,
            data: { app: "mira_studio", full_name: f.name.trim(), business_name: f.business.trim(), phone: f.phone.trim() },
          },
        });
        if (error) throw error;
        if (!data.session) setMsg({ kind: "ok", text: `We’ve sent a verification link to ${f.email}. Open it to activate your account.` });
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: home });
        if (error) throw error;
        setMsg({ kind: "ok", text: "If that email has an account, a reset link is on its way." });
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : "Something went wrong.";
      setMsg({ kind: "err", text: /invalid login/i.test(text) ? "Email or password is incorrect." : text });
    } finally {
      setBusy(false);
    }
  }

  if (recovery) {
    return (
      <Shell>
        <p>Choose a new password for your account.</p>
        <form className="auth-form" onSubmit={submit}>
          <label className="login-field">
            <Lock size={16} />
            <input type="password" required minLength={8} value={f.password} onChange={set("password")} placeholder="New password (8+ characters)" autoComplete="new-password" />
          </label>
          {msg && <p className={msg.kind === "err" ? "login-error" : "login-ok"}>{msg.text}</p>}
          <button className="btn-s dark wide" disabled={busy}>
            {busy ? <Loader2 size={16} className="spin" /> : null} Save password
          </button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="seg auth-tabs">
        <button className={mode === "in" ? "on" : ""} onClick={() => (setMode("in"), setMsg(null))} type="button">
          Sign in
        </button>
        <button className={mode === "up" ? "on" : ""} onClick={() => (setMode("up"), setMsg(null))} type="button">
          Create account
        </button>
      </div>
      <p>
        {mode === "up"
          ? "Create your workspace. The MIRΛ team verifies every account before it opens."
          : mode === "forgot"
            ? "Enter your email and we’ll send a reset link."
            : "Plan, create and schedule social media for every brand you manage."}
      </p>
      <form className="auth-form" onSubmit={submit}>
        {mode === "up" && (
          <>
            <input className="inp" required value={f.name} onChange={set("name")} placeholder="Your name" autoComplete="name" />
            <input className="inp" required value={f.business} onChange={set("business")} placeholder="Business / agency name" autoComplete="organization" />
            <input className="inp" value={f.phone} onChange={set("phone")} placeholder="Phone / WhatsApp" inputMode="tel" autoComplete="tel" />
          </>
        )}
        <label className="login-field">
          <Mail size={16} />
          <input type="email" required value={f.email} onChange={set("email")} placeholder="Email" autoComplete="email" />
        </label>
        {mode !== "forgot" && (
          <label className="login-field">
            <Lock size={16} />
            <input
              type="password"
              required
              minLength={mode === "up" ? 8 : undefined}
              value={f.password}
              onChange={set("password")}
              placeholder={mode === "up" ? "Password (8+ characters)" : "Password"}
              autoComplete={mode === "up" ? "new-password" : "current-password"}
            />
          </label>
        )}
        {msg && <p className={msg.kind === "err" ? "login-error" : "login-ok"}>{msg.text}</p>}
        <button className="btn-s dark wide" disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : null}
          {mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"} <ArrowRight size={16} />
        </button>
      </form>
      {mode === "in" && (
        <button className="link-btn center" type="button" onClick={() => (setMode("forgot"), setMsg(null))}>
          Forgot password?
        </button>
      )}
      {mode === "forgot" && (
        <button className="link-btn center" type="button" onClick={() => (setMode("in"), setMsg(null))}>
          Back to sign in
        </button>
      )}
    </Shell>
  );
}

function StatusScreen({
  account,
  session,
  onRefresh,
  onSignOut,
}: {
  account: StudioAccount | null;
  session: Session;
  onRefresh: () => void;
  onSignOut: () => void;
}) {
  const sb = supabaseBrowser();
  const [f, setF] = useState({ business: "", name: "", phone: "" });
  const [busy, setBusy] = useState(false);

  if (!account) {
    return (
      <Shell>
        <p>
          You’re signed in as <b>{session.user.email}</b>, which doesn’t have MIRΛ Studio yet. Request access and the MIRΛ team will verify it.
        </p>
        <form
          className="auth-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            await sb.rpc("mira_request_access", { p_business: f.business, p_name: f.name, p_phone: f.phone });
            setBusy(false);
            onRefresh();
          }}
        >
          <input className="inp" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" />
          <input className="inp" required value={f.business} onChange={(e) => setF({ ...f, business: e.target.value })} placeholder="Business / agency name" />
          <input className="inp" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Phone / WhatsApp" />
          <button className="btn-s dark wide" disabled={busy}>
            Request Studio access <ArrowRight size={16} />
          </button>
        </form>
        <button className="link-btn center" onClick={onSignOut}>
          <LogOut size={13} /> Use a different account
        </button>
      </Shell>
    );
  }

  const pending = account.status === "pending";
  return (
    <Shell>
      <div className={`status-pill ${account.status}`}>
        {pending ? <Clock size={16} /> : <ShieldAlert size={16} />}
        {pending ? "Waiting for approval" : account.status === "paused" ? "Account paused" : "Access not approved"}
      </div>
      <p>
        {pending
          ? `Thanks${account.full_name ? `, ${account.full_name.split(" ")[0]}` : ""}! The MIRΛ team is verifying ${account.business_name || "your account"}. This page opens your workspace automatically once it’s approved.`
          : account.status === "paused"
            ? "Access to this workspace is paused. Your data is safe. Contact the MIRΛ team to restore access."
            : "This account wasn’t approved for MIRΛ Studio. Contact the MIRΛ team if you think this is a mistake."}
      </p>
      {account.status_note && <p className="status-note">“{account.status_note}”</p>}
      <div className="status-actions">
        <button className="btn-s" onClick={onRefresh}>
          <RefreshCw size={14} /> Check again
        </button>
        <button className="btn-s" onClick={onSignOut}>
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </Shell>
  );
}

export function StudioAuthGate({ children }: { children: React.ReactNode }) {
  const sb = supabaseBrowser();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [account, setAccount] = useState<StudioAccount | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const loadAccount = useCallback(async () => {
    if (!session) return;
    const { data } = await sb.from("mira_accounts").select("*").eq("id", session.user.id).maybeSingle();
    setAccount((data as StudioAccount | null) ?? null);
  }, [sb, session]);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) {
      setAccount(undefined);
      return;
    }
    loadAccount();
    // Approval / pause reaches an open app instantly, with a polling fallback.
    const channel = sb
      .channel(`mira-account-${session.user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "mira_accounts", filter: `id=eq.${session.user.id}` }, () => loadAccount())
      .subscribe();
    const t = setInterval(loadAccount, 20_000);
    return () => {
      clearInterval(t);
      sb.removeChannel(channel);
    };
  }, [sb, session, loadAccount]);

  const signOut = useCallback(async () => {
    await sb.auth.signOut();
    setAccount(undefined);
  }, [sb]);

  if (session === undefined || (session && account === undefined && !recovery)) {
    return (
      <div className="login">
        <Loader2 className="spin" size={22} />
      </div>
    );
  }
  if (!session || recovery) return <AuthForms recovery={recovery && !!session} onRecovered={() => setRecovery(false)} />;
  if (!account || account.status !== "approved") {
    return <StatusScreen account={account ?? null} session={session} onRefresh={loadAccount} onSignOut={signOut} />;
  }
  return <AuthContext.Provider value={{ session, account, signOut }}>{children}</AuthContext.Provider>;
}
