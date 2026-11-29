"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, CheckCircle2, Clock3, Link2, Loader2, RefreshCw, ShieldCheck, Trash2, Zap } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { supabaseBrowser } from "@/lib/supabase";
import type { SocialAccount } from "@/lib/studio/types";
import { useDialogs } from "@/components/ui/dialogs";
import { ClientAvatar, PageHead, PlatformDot } from "@/components/studio/ui";
import { AccountAvatar, SOCIAL_LABEL, accountLabel } from "@/components/studio/social";

const PROVIDERS = [
  {
    id: "meta" as const,
    title: "Facebook & Instagram",
    text: "Connect Facebook Pages and the Instagram business or creator accounts linked to them. Posts, reels, stories and carousels.",
    platforms: ["facebook", "instagram"] as const,
  },
  {
    id: "linkedin" as const,
    title: "LinkedIn",
    text: "Connect a LinkedIn profile to share text and photo posts.",
    platforms: ["linkedin"] as const,
  },
];

function AccountsInner() {
  const { state, social, integrations, refreshSocial, connect } = useStudio();
  const { confirm, toast } = useDialogs();
  const params = useSearchParams();
  const router = useRouter();
  const [brand, setBrand] = useState<string>(params.get("client") ?? state.clients[0]?.id ?? "");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!brand && state.clients[0]) setBrand(state.clients[0].id);
  }, [brand, state.clients]);

  // Messages coming back from Facebook / LinkedIn.
  useEffect(() => {
    const ok = params.get("connected");
    const err = params.get("error");
    if (!ok && !err) return;
    if (ok) {
      const n = Number(params.get("count") || 1);
      toast(`${n} account${n === 1 ? "" : "s"} connected from ${ok === "meta" ? "Facebook & Instagram" : "LinkedIn"}`);
      refreshSocial();
    }
    if (err) toast(err, "err");
    router.replace("/mirastudio/accounts");
  }, [params, router, toast, refreshSocial]);

  const byBrand = useMemo(() => {
    const groups = new Map<string, SocialAccount[]>();
    for (const a of social) {
      const k = a.client_id && state.clients.some((c) => c.id === a.client_id) ? a.client_id : "";
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(a);
    }
    return groups;
  }, [social, state.clients]);

  async function start(p: "meta" | "linkedin") {
    setBusy(p);
    const err = await connect(p, brand || null);
    if (err) {
      toast(err, "err");
      setBusy(null);
    }
  }

  async function assign(a: SocialAccount, clientId: string) {
    const { error } = await supabaseBrowser().from("mira_social_accounts").update({ client_id: clientId || null }).eq("id", a.id);
    if (error) return toast(error.message, "err");
    await refreshSocial();
    toast(`${accountLabel(a)} moved to ${state.clients.find((c) => c.id === clientId)?.name ?? "Unassigned"}`);
  }

  async function disconnect(a: SocialAccount) {
    if (!(await confirm({ title: `Disconnect ${accountLabel(a)}?`, body: "Scheduled posts won’t be published to it any more. You can connect it again at any time.", confirmLabel: "Disconnect", danger: true }))) return;
    const { error } = await supabaseBrowser().from("mira_social_accounts").delete().eq("id", a.id);
    if (error) return toast(error.message, "err");
    await refreshSocial();
    toast(`${accountLabel(a)} disconnected`);
  }

  const groups = [...state.clients.map((c) => ({ id: c.id, client: c })), { id: "", client: undefined }].filter((g) => (byBrand.get(g.id)?.length ?? 0) > 0);

  return (
    <div className="page">
      <PageHead
        eyebrow="Connected accounts"
        title="Your social media, connected"
        actions={
          <button className="btn-s" onClick={() => refreshSocial().then(() => toast("Accounts refreshed", "info"))}>
            <RefreshCw size={14} /> Refresh
          </button>
        }
      />

      <section className="connect-hero card pad-lg">
        <div className="ch-copy">
          <h2>Connect once. Publish everywhere, on time.</h2>
          <p>
            Choose the brand, sign in with the platform and pick the pages you manage. MIRΛ Studio then publishes your scheduled posts automatically —
            nobody has to be online.
          </p>
          <ul className="ch-points">
            <li>
              <ShieldCheck size={16} /> Official sign-in. We never see your password.
            </li>
            <li>
              <Zap size={16} /> Posts go live automatically at the scheduled minute.
            </li>
            <li>
              <Clock3 size={16} /> Disconnect any time — from here or from the platform.
            </li>
          </ul>
        </div>
        <div className="ch-brand">
          <label className="lbl">Connect accounts for</label>
          {state.clients.length === 0 ? (
            <p className="muted small">Add a brand on the Clients page first.</p>
          ) : (
            <div className="client-pick">
              {state.clients.map((c) => (
                <button key={c.id} className={c.id === brand ? "on" : ""} onClick={() => setBrand(c.id)}>
                  <ClientAvatar client={c} size={24} /> {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="providers">
        {PROVIDERS.map((p) => {
          const ready = integrations[p.id];
          const count = social.filter((a) => (p.platforms as readonly string[]).includes(a.platform)).length;
          return (
            <article className={`provider ${ready ? "" : "off"}`} key={p.id}>
              <div className="pv-icons">
                {p.platforms.map((pl) => (
                  <PlatformDot key={pl} platform={pl} size={34} />
                ))}
              </div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <div className="pv-foot">
                {count > 0 && (
                  <span className="pv-count">
                    <CheckCircle2 size={14} /> {count} connected
                  </span>
                )}
                {ready ? (
                  <button className="btn-s dark" disabled={!!busy || !brand} onClick={() => start(p.id)}>
                    {busy === p.id ? <Loader2 size={15} className="spin" /> : <Link2 size={15} />} {count ? "Connect more" : "Connect"}
                  </button>
                ) : (
                  <span className="pv-soon">Being switched on by MIRΛ</span>
                )}
              </div>
            </article>
          );
        })}
        <article className="provider off">
          <div className="pv-icons">
            <PlatformDot platform="youtube" size={34} />
            <PlatformDot platform="threads" size={34} />
            <PlatformDot platform="x" size={34} />
            <PlatformDot platform="gbp" size={34} />
          </div>
          <h3>More platforms</h3>
          <p>YouTube, Threads, X and Google Business Profile are on the way.</p>
          <div className="pv-foot">
            <span className="pv-soon">Coming soon</span>
          </div>
        </article>
      </div>

      <h2 className="sec-title">Connected accounts</h2>
      {social.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <Link2 size={22} />
          </span>
          <h4>No accounts connected yet</h4>
          <p>Pick a brand above and connect its Facebook Page, Instagram or LinkedIn.</p>
        </div>
      ) : (
        <div className="acc-groups">
          {groups.map((g) => (
            <section className="card" key={g.id || "none"}>
              <div className="card-head">
                <h2>
                  {g.client ? <ClientAvatar client={g.client} size={26} /> : null}
                  {g.client?.name ?? "Not assigned to a brand"}
                </h2>
                <span className="muted small">{byBrand.get(g.id)?.length} accounts</span>
              </div>
              <ul className="acc-rows">
                {(byBrand.get(g.id) ?? []).map((a) => (
                  <li key={a.id}>
                    <AccountAvatar acc={a} />
                    <div className="acc-main">
                      <strong>{accountLabel(a)}</strong>
                      <span>
                        {SOCIAL_LABEL[a.platform]} · connected {new Date(a.connected_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </span>
                    </div>
                    <span className={`acc-state ${a.status}`}>{a.status === "connected" ? "Live" : a.status === "expired" ? "Reconnect needed" : "Error"}</span>
                    {a.status !== "connected" && integrations[a.platform === "linkedin" ? "linkedin" : "meta"] && (
                      <button className="btn-s sm" onClick={() => start(a.platform === "linkedin" ? "linkedin" : "meta")}>
                        Reconnect <ArrowUpRight size={13} />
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
