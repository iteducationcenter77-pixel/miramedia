"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Copy, Link2, Loader2, MessageCircle, Plus, RefreshCw, Send, ShieldCheck, Trash2, Zap } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { supabaseBrowser } from "@/lib/supabase";
import type { Platform, SocialAccount } from "@/lib/studio/types";
import { platformMeta } from "@/lib/studio/meta";
import { useDialogs } from "@/components/ui/dialogs";
import { ClientAvatar, Modal, PageHead, PlatformDot } from "@/components/studio/ui";
import { AccountAvatar, SOCIAL_LABEL, accountLabel } from "@/components/studio/social";

const TILES: { id: Platform; hint: string }[] = [
  { id: "instagram", hint: "Business or Creator account" },
  { id: "facebook", hint: "Facebook Page" },
  { id: "youtube", hint: "YouTube channel" },
  { id: "linkedin", hint: "Profile or Company Page" },
  { id: "tiktok", hint: "TikTok account" },
  { id: "x", hint: "X (Twitter) account" },
  { id: "threads", hint: "Threads profile" },
  { id: "gbp", hint: "Google Business Profile" },
  { id: "pinterest", hint: "Pinterest account" },
];

function AccountsInner() {
  const { state, social, integrations, refreshSocial, connect, zernioConnect, syncSocial, disconnectSocial } = useStudio();
  const { confirm, toast } = useDialogs();
  const params = useSearchParams();
  const router = useRouter();
  const [brand, setBrand] = useState<string>(params.get("client") ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [share, setShare] = useState<{ platform: Platform; url: string } | null>(null);

  useEffect(() => {
    if ((!brand || !state.clients.some((c) => c.id === brand)) && state.clients[0]) setBrand(state.clients[0].id);
  }, [brand, state.clients]);

  // Messages coming back from the platform sign-in.
  useEffect(() => {
    const ok = params.get("connected");
    const err = params.get("error");
    if (!ok && !err) return;
    if (ok) {
      const n = Number(params.get("count") || 1);
      toast(`${n} account${n === 1 ? "" : "s"} connected`);
      refreshSocial();
    }
    if (err) toast(err, "err");
    router.replace("/mirastudio/accounts");
  }, [params, router, toast, refreshSocial]);

  const client = state.clients.find((c) => c.id === brand);
  const brandAccounts = useMemo(() => social.filter((a) => a.client_id === brand), [social, brand]);
  const ready = integrations.zernio;
  const directReady = integrations.meta || integrations.linkedin;

  async function connectHere(p: Platform) {
    if (!brand) return toast("Choose a brand first.", "err");
    setBusy(`c-${p}`);
    const r = await zernioConnect(p, brand, "redirect");
    if (r.error) {
      toast(r.error, "err");
      setBusy(null);
    }
  }

  async function sendLink(p: Platform) {
    if (!brand) return toast("Choose a brand first.", "err");
    setBusy(`l-${p}`);
    const r = await zernioConnect(p, brand, "link");
    setBusy(null);
    if (r.error || !r.url) return toast(r.error || "Couldn’t create a link.", "err");
    setShare({ platform: p, url: r.url });
  }

  async function refresh() {
    setBusy("sync");
    const err = await syncSocial();
    setBusy(null);
    toast(err || "Accounts refreshed", err ? "err" : "info");
  }

  async function assign(a: SocialAccount, clientId: string) {
    const { error } = await supabaseBrowser().from("mira_social_accounts").update({ client_id: clientId || null }).eq("id", a.id);
    if (error) return toast(error.message, "err");
    await refreshSocial();
    toast(`${accountLabel(a)} moved to ${state.clients.find((c) => c.id === clientId)?.name ?? "No brand"}`);
  }

  async function disconnect(a: SocialAccount) {
    if (!(await confirm({ title: `Disconnect ${accountLabel(a)}?`, body: "Scheduled posts won’t be published to it any more. You can connect it again at any time.", confirmLabel: "Disconnect", danger: true }))) return;
    const err = await disconnectSocial(a.id);
    if (err) return toast(err, "err");
    toast(`${accountLabel(a)} disconnected`);
  }

  const shareText = share && client ? `Hello! Please tap this secure link to connect ${client.name}’s ${platformMeta[share.platform].label} to MIRΛ Studio, so our team can schedule your posts. You sign in with ${platformMeta[share.platform].label} yourself — we never see your password. The link works for 7 days.\n\n${share.url}` : "";

  return (
    <div className="page">
      <PageHead
        eyebrow="Connected accounts"
        title="Client social accounts"
        actions={
          <button className="btn-s" onClick={refresh} disabled={busy === "sync"}>
            {busy === "sync" ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />} Refresh
          </button>
        }
      />

      {state.clients.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <Plus size={22} />
          </span>
          <h4>Add your first client brand</h4>
          <p>Each client — for example a school or academy — is a brand with its own social accounts.</p>
          <Link className="btn-s dark" href="/mirastudio/clients">
            Add a brand
          </Link>
        </div>
      ) : (
        <>
          <section className="card pad-lg brand-bar">
            <label className="lbl">Connecting accounts for</label>
            <div className="client-pick">
              {state.clients.map((c) => (
                <button key={c.id} className={c.id === brand ? "on" : ""} onClick={() => setBrand(c.id)}>
                  <ClientAvatar client={c} size={26} /> {c.name}
                  <em className="pick-count">{social.filter((a) => a.client_id === c.id).length}</em>
                </button>
              ))}
              <Link className="add-brand" href="/mirastudio/clients">
                <Plus size={14} /> New brand
              </Link>
            </div>
          </section>

          {!ready && !directReady && (
            <div className="info-bar warn-info">
              <ShieldCheck size={16} />
              <p>
                Account connections aren’t switched on yet. The MIRΛ administrator switches them on once in <b>MIRΛ Admin → Integrations</b> (Zernio API key).
                After that, every platform below can be connected.
              </p>
            </div>
          )}

          <div className="pf-tiles">
            {TILES.map((t) => {
              const here = brandAccounts.filter((a) => a.platform === t.id);
              return (
                <article className={`pf-tile ${here.length ? "has" : ""} ${ready ? "" : "off"}`} key={t.id}>
                  <div className="pf-tile-top">
                    <PlatformDot platform={t.id} size={36} />
                    {here.length > 0 && (
                      <span className="pv-count">
                        <CheckCircle2 size={13} /> {here.length}
                      </span>
                    )}
                  </div>
                  <h3>{platformMeta[t.id].label}</h3>
                  <p>{here.length ? here.map(accountLabel).join(", ") : t.hint}</p>
                  {ready ? (
                    <div className="pf-tile-actions">
                      <button className="btn-s dark sm" disabled={!!busy} onClick={() => connectHere(t.id)}>
                        {busy === `c-${t.id}` ? <Loader2 size={13} className="spin" /> : <Zap size={13} />} {here.length ? "Add" : "Connect"}
                      </button>
                      <button className="btn-s sm" disabled={!!busy} onClick={() => sendLink(t.id)} title="Send a connect link to the client">
                        {busy === `l-${t.id}` ? <Loader2 size={13} className="spin" /> : <Send size={13} />} Send link
                      </button>
                    </div>
                  ) : (t.id === "facebook" || t.id === "instagram") && integrations.meta ? (
                    <button className="btn-s dark sm" onClick={() => connect("meta", brand).then((e) => e && toast(e, "err"))}>
                      <Link2 size={13} /> Connect
                    </button>
                  ) : t.id === "linkedin" && integrations.linkedin ? (
                    <button className="btn-s dark sm" onClick={() => connect("linkedin", brand).then((e) => e && toast(e, "err"))}>
                      <Link2 size={13} /> Connect
                    </button>
                  ) : (
                    <span className="pv-soon">Not switched on yet</span>
                  )}
                </article>
              );
            })}
          </div>

          <p className="hint how">
            <b>Connect</b> opens the platform here — sign in with the client’s account (or one that manages their Page). <b>Send link</b> gives you a
            secure 7-day link to send the client on WhatsApp; they connect from their own phone and it appears here (press Refresh).
          </p>

          <h2 className="sec-title">All connected accounts</h2>
          {social.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">
                <Link2 size={22} />
              </span>
              <h4>No accounts connected yet</h4>
              <p>Pick a client brand above and connect its Instagram, Facebook, YouTube and more.</p>
            </div>
          ) : (
            <div className="acc-groups">
              {[...state.clients.map((c) => ({ id: c.id, client: c })), { id: "", client: undefined }]
                .map((g) => ({ ...g, list: social.filter((a) => (g.id ? a.client_id === g.id : !a.client_id || !state.clients.some((c) => c.id === a.client_id))) }))
                .filter((g) => g.list.length > 0)
                .map((g) => (
                  <section className="card" key={g.id || "none"}>
                    <div className="card-head">
                      <h2>
                        {g.client ? <ClientAvatar client={g.client} size={26} /> : null}
                        {g.client?.name ?? "Not assigned to a brand"}
                      </h2>
                      <span className="muted small">{g.list.length} accounts</span>
                    </div>
                    <ul className="acc-rows">
                      {g.list.map((a) => (
                        <li key={a.id}>
                          <AccountAvatar acc={a} />
                          <div className="acc-main">
                            <strong>{accountLabel(a)}</strong>
                            <span>
                              {SOCIAL_LABEL[a.platform]} · connected {new Date(a.connected_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </span>
                          </div>
                          <span className={`acc-state ${a.status}`}>{a.status === "connected" ? "Live" : "Reconnect needed"}</span>
                          {a.status !== "connected" && ready && g.id && (
                            <button className="btn-s sm" onClick={() => (setBrand(g.id), connectHere(a.platform))}>
                              Reconnect
                            </button>
                          )}
                          <select className="inp sel sm" value={a.client_id ?? ""} onChange={(e) => assign(a, e.target.value)} aria-label="Brand">
                            <option value="">No brand</option>
                            {state.clients.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <button className="icon-btn" aria-label={`Disconnect ${accountLabel(a)}`} onClick={() => disconnect(a)}>
                            <Trash2 size={15} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
            </div>
          )}
        </>
      )}

      <Modal open={!!share} onClose={() => setShare(null)} title={share ? `Send ${platformMeta[share.platform].label} link to ${client?.name ?? "client"}` : ""}>
        {share && (
          <div className="share">
            <p className="muted small">The client opens this link, signs in with their own account and picks what to connect. It works for 7 days.</p>
            <div className="copy-row">
              <code>{share.url}</code>
              <button className="icon-btn" aria-label="Copy link" onClick={() => navigator.clipboard.writeText(share.url).then(() => toast("Link copied", "info"))}>
                <Copy size={15} />
              </button>
            </div>
            <div className="modal-foot">
              <button className="btn-s" onClick={() => navigator.clipboard.writeText(shareText).then(() => toast("Message copied", "info"))}>
                <Copy size={14} /> Copy message
              </button>
              <a className="btn-s dark" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={14} /> Send on WhatsApp
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AccountsPage() {
  return (
    <Suspense>
      <AccountsInner />
    </Suspense>
  );
}
