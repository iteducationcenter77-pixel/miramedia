"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, ExternalLink, KeyRound, Loader2, Lock } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { useDialogs } from "@/components/ui/dialogs";

const FN = "https://hqvnrwmiefnrkmmhxxyr.supabase.co/functions/v1/mira-social";

interface Row {
  platform: "meta" | "linkedin" | "zernio";
  app_id: string | null;
  has_secret: boolean;
  enabled: boolean;
  updated_at: string;
}

const INFO = {
  zernio: {
    title: "Zernio — all platforms (recommended)",
    console: "https://zernio.com/dashboard",
    consoleLabel: "Zernio dashboard",
    idLabel: "",
    secretLabel: "API key",
    steps: [
      "Open the Zernio dashboard → API keys → Create key (full access). Copy it.",
      "Paste it here, tick “Allow Studio users to connect”, then click Save and Activate.",
      "Activate checks the key, brands the connect screen as “MIRΛ Studio” and registers the account webhook.",
      "Billing: in Zernio → Billing add a payment method (2 accounts are free; then about $6, falling to $3, per connected account per month).",
      "Every client brand in Studio becomes its own Zernio profile automatically — no Meta or LinkedIn app review needed.",
    ],
  },
  meta: {
    title: "Facebook & Instagram (Meta)",
    console: "https://developers.facebook.com/apps",
    consoleLabel: "Meta for Developers",
    idLabel: "App ID",
    secretLabel: "App secret",
    steps: [
      "Open Meta for Developers → Create app → choose “Other” → “Business”, name it “MIRΛ Studio”.",
      "Add the products “Facebook Login for Business” and “Instagram” (Instagram API with Facebook Login).",
      "Facebook Login → Settings → Valid OAuth Redirect URIs: paste the redirect URL below and save.",
      "App settings → Basic: copy the App ID and App secret into this form. Add a privacy policy URL (miramedia.vercel.app) and your app icon.",
      "While the app is in Development mode only people with a role on the app can connect. For your customers, request Advanced Access for pages_show_list, pages_read_engagement, pages_manage_posts, instagram_basic, instagram_content_publish and business_management in App Review, then switch the app to Live.",
      "Instagram accounts must be Business or Creator accounts linked to a Facebook Page.",
    ],
  },
  linkedin: {
    title: "LinkedIn",
    console: "https://www.linkedin.com/developers/apps",
    consoleLabel: "LinkedIn Developers",
    idLabel: "Client ID",
    secretLabel: "Client secret",
    steps: [
      "Open LinkedIn Developers → Create app (link it to the MIRΛ LinkedIn Page).",
      "Products tab: add “Sign In with LinkedIn using OpenID Connect” and “Share on LinkedIn”.",
      "Auth tab → Authorized redirect URLs: add the redirect URL below.",
      "Copy the Client ID and Client secret into this form.",
    ],
  },
};

function Card({ row, onSaved }: { row: Row; onSaved: () => void }) {
  const info = INFO[row.platform];
  const { toast } = useDialogs();
  const [appId, setAppId] = useState(row.app_id ?? "");
  const [secret, setSecret] = useState("");
  const [enabled, setEnabled] = useState(row.enabled);
  const [busy, setBusy] = useState(false);
  const redirect = `${FN}/callback/${row.platform}`;
  const live = row.enabled && (row.platform === "zernio" || !!row.app_id) && row.has_secret;
  const [steps, setSteps] = useState<string[] | null>(null);

  async function activate() {
    setBusy(true);
    setSteps(null);
    const { data } = await supabaseAdmin().auth.getSession();
    try {
      const res = await fetch(`${FN}/zernio/setup`, { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
      const j = await res.json();
      if (!res.ok) toast(j.error || "Activation failed", "err");
      else {
        setSteps(j.steps ?? []);
        toast("Zernio is active — Studio users can connect accounts now");
      }
    } catch {
      toast("Couldn’t reach the server.", "err");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setAppId(row.app_id ?? "");
    setEnabled(row.enabled);
  }, [row]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabaseAdmin().rpc("mira_admin_save_integration", {
      p_platform: row.platform,
      p_app_id: row.platform === "zernio" ? "" : appId,
      p_secret: secret || null,
      p_enabled: enabled,
    });
    setBusy(false);
    if (error) return toast(error.message, "err");
    setSecret("");
    toast(`${info.title} saved`);
    onSaved();
  }

  return (
    <section className="card pad-lg integ">
      <div className="integ-head">
        <div>
          <h2>{info.title}</h2>
          <span className={`integ-state ${live ? "on" : ""}`}>{live ? "Live — Studio users can connect" : "Not switched on yet"}</span>
        </div>
        <a className="btn-s" href={info.console} target="_blank" rel="noopener noreferrer">
          {info.consoleLabel} <ExternalLink size={13} />
        </a>
      </div>

      <div className="integ-grid">
        <form className="integ-form" onSubmit={save}>
          {row.platform !== "zernio" && (
            <>
              <label className="lbl">{info.idLabel}</label>
              <input className="inp" value={appId} onChange={(e) => setAppId(e.target.value)} placeholder={`Paste the ${info.idLabel}`} autoComplete="off" />
            </>
          )}
          <label className="lbl">
            {info.secretLabel}
            {row.has_secret && (
              <span className="saved">
                <Lock size={11} /> saved
              </span>
            )}
          </label>
          <input
            className="inp"
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder={row.has_secret ? "•••••••• (leave empty to keep)" : `Paste the ${info.secretLabel}`}
            autoComplete="new-password"
          />
          <p className="hint">Stored encrypted in Supabase Vault. It is never shown again and never sent to browsers.</p>
          {row.platform !== "zernio" && <label className="lbl">Redirect URL (paste into the platform)</label>}
          <div className="copy-row" hidden={row.platform === "zernio"}>
            <code>{redirect}</code>
            <button
              type="button"
              className="icon-btn"
              aria-label="Copy redirect URL"
              onClick={() => navigator.clipboard.writeText(redirect).then(() => toast("Redirect URL copied", "info"))}
            >
              <Copy size={15} />
            </button>
          </div>
          <label className="check" style={{ marginTop: 14 }}>
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Allow Studio users to connect {info.title}
          </label>
          <div className="modal-foot" style={{ justifyContent: "flex-start" }}>
            <button className="btn-s dark" disabled={busy}>
              {busy ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Save
            </button>
            {row.platform === "zernio" && (
              <button type="button" className="btn-s" disabled={busy || !live} onClick={activate} title={live ? "" : "Save the API key first"}>
                Activate
              </button>
            )}
          </div>
          {steps && (
            <ul className="setup-steps">
              {steps.map((x) => (
                <li key={x}>
                  <Check size={13} /> {x}
                </li>
              ))}
            </ul>
          )}
        </form>
        <div className="integ-steps">
          <h4>
            <KeyRound size={14} /> One-time setup
          </h4>
          <ol>
            {info.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function Integrations() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const load = useCallback(async () => {
    const sb = supabaseAdmin();
    const [{ data }, { data: st }] = await Promise.all([sb.rpc("mira_admin_integrations"), sb.rpc("mira_admin_publish_stats")]);
    setRows((data as Row[]) ?? []);
    setStats((st as Record<string, number>) ?? null);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (!rows)
    return (
      <p className="muted">
        <Loader2 size={14} className="spin" /> Loading…
      </p>
    );
  return (
    <div className="integ-wrap">
      {stats && (
        <div className="kpis">
          <div className="kpi">
            <strong>{stats.connected}</strong>
            <span>Connected social accounts</span>
          </div>
          <div className="kpi">
            <strong>{stats.scheduled}</strong>
            <span>Posts waiting to publish</span>
          </div>
          <div className="kpi">
            <strong>{stats.published_today}</strong>
            <span>Published today · {stats.published_total} total</span>
          </div>
          <div className="kpi">
            <strong>{stats.failed_7d}</strong>
            <span>Failed in the last 7 days</span>
          </div>
        </div>
      )}
      <p className="lead-note">
        <CheckCircle2 size={14} style={{ verticalAlign: "-2px", color: "#1f6b3a" }} /> Automatic publishing runs every minute in Supabase. Once a platform is
        switched on here, every approved Studio user can connect their own accounts on <b>Studio → Accounts</b>.
      </p>
      {rows.map((r) => (
        <Card key={r.platform} row={r} onSaved={load} />
      ))}
    </div>
  );
}
