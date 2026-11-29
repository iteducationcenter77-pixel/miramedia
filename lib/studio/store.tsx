"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Activity, Client, MediaItem, Post, StudioAction, StudioState } from "./types";
import { emptyState } from "./seed";
import { uid } from "./meta";
import { supabaseBrowser } from "@/lib/supabase";

function log(state: StudioState, text: string, by: Activity["by"] = "team"): Activity[] {
  return [{ id: uid("act"), text, by, at: new Date().toISOString() }, ...state.activity].slice(0, 60);
}

function clientName(state: StudioState, id: string) {
  return state.clients.find((c) => c.id === id)?.name ?? "client";
}

export function reduce(state: StudioState, action: StudioAction, by: Activity["by"] = "team"): StudioState {
  switch (action.type) {
    case "create_post": {
      const p = action.post;
      return {
        ...state,
        posts: [p, ...state.posts],
        activity: log(state, `${p.status === "scheduled" ? "Scheduled" : "Created"} ${p.format} “${p.title}” for ${clientName(state, p.clientId)}`, by),
      };
    }
    case "update_post": {
      const existing = state.posts.find((p) => p.id === action.id);
      if (!existing) return state;
      return {
        ...state,
        posts: state.posts.map((p) => (p.id === action.id ? { ...p, ...action.patch, updatedAt: new Date().toISOString() } : p)),
        activity: log(state, `Updated “${existing.title}”`, by),
      };
    }
    case "delete_post": {
      const existing = state.posts.find((p) => p.id === action.id);
      if (!existing) return state;
      return { ...state, posts: state.posts.filter((p) => p.id !== action.id), activity: log(state, `Deleted “${existing.title}”`, by) };
    }
    case "add_client":
      return { ...state, clients: [...state.clients, action.client], activity: log(state, `Added client ${action.client.name}`, by) };
    case "update_client":
      return { ...state, clients: state.clients.map((c) => (c.id === action.id ? { ...c, ...action.patch } : c)) };
    case "delete_client": {
      const name = clientName(state, action.id);
      return {
        ...state,
        clients: state.clients.filter((c) => c.id !== action.id),
        posts: state.posts.filter((p) => p.clientId !== action.id),
        activity: log(state, `Removed client ${name}`, by),
      };
    }
    case "connect_account":
      return {
        ...state,
        clients: state.clients.map((c) =>
          c.id === action.clientId ? { ...c, accounts: [...c.accounts.filter((a) => a.platform !== action.account.platform), action.account] } : c,
        ),
        activity: log(state, `Linked ${action.account.platform} ${action.account.handle} to ${clientName(state, action.clientId)}`, by),
      };
    case "disconnect_account":
      return {
        ...state,
        clients: state.clients.map((c) => (c.id === action.clientId ? { ...c, accounts: c.accounts.filter((a) => a.id !== action.accountId) } : c)),
        activity: log(state, `Disconnected an account from ${clientName(state, action.clientId)}`, by),
      };
    case "add_media":
      return { ...state, media: [action.item, ...state.media] };
    case "delete_media":
      return { ...state, media: state.media.filter((m) => m.id !== action.id) };
    case "set_workspace":
      return { ...state, workspace: action.name };
    case "replace_state":
      return action.state;
    default:
      return state;
  }
}

/* ───────────── Saving to Supabase ───────────── */

type Row = { owner: string; id: string; data: unknown; updated_at: string };
type Change = { table: string; upserts: Row[]; deletes: string[] };

function diff<T extends { id: string }>(table: string, owner: string, prev: T[], next: T[]): Change | null {
  const before = new Map(prev.map((x) => [x.id, x]));
  const after = new Set(next.map((x) => x.id));
  const now = new Date().toISOString();
  const upserts = next.filter((x) => before.get(x.id) !== x).map((x) => ({ owner, id: x.id, data: x, updated_at: now }));
  const deletes = prev.filter((x) => !after.has(x.id)).map((x) => x.id);
  return upserts.length || deletes.length ? { table, upserts, deletes } : null;
}

function changesBetween(prev: StudioState, next: StudioState, owner: string): Change[] {
  return [
    diff<Client>("mira_clients", owner, prev.clients, next.clients),
    diff<Post>("mira_posts", owner, prev.posts, next.posts),
    diff<MediaItem>("mira_media", owner, prev.media, next.media),
    diff<Activity>("mira_activity", owner, prev.activity, next.activity),
  ].filter(Boolean) as Change[];
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type Ctx = {
  state: StudioState;
  ready: boolean;
  userId: string;
  dispatch: (action: StudioAction, by?: Activity["by"]) => void;
  apply: (actions: StudioAction[], by?: Activity["by"]) => void;
  saveStatus: SaveStatus;
  saveError: string | null;
};

const StudioContext = createContext<Ctx | null>(null);

export function StudioProvider({ userId, workspace, children }: { userId: string; workspace: string; children: React.ReactNode }) {
  const router = useRouter();
  const sb = supabaseBrowser();
  const [ready, setReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [state, rawDispatch] = useReducer(
    (s: StudioState, a: { action: StudioAction; by: Activity["by"] }) => reduce(s, a.action, a.by),
    workspace,
    emptyState,
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const queue = useRef<Promise<void>>(Promise.resolve());

  // Load the workspace from Supabase.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const load = async <T,>(table: string, limit?: number) => {
        let q = sb.from(table).select("data").eq("owner", userId).order("updated_at", { ascending: false });
        if (limit) q = q.limit(limit);
        const { data, error } = await q;
        if (error) throw error;
        return (data ?? []).map((r) => r.data as T);
      };
      try {
        const [clients, posts, media, activity] = await Promise.all([
          load<Client>("mira_clients"),
          load<Post>("mira_posts"),
          load<MediaItem>("mira_media"),
          load<Activity>("mira_activity", 60),
        ]);
        if (cancelled) return;
        clients.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        activity.sort((a, b) => b.at.localeCompare(a.at));
        rawDispatch({ action: { type: "replace_state", state: { version: 1, workspace, clients, posts, media, activity } }, by: "team" });
        setReady(true);
      } catch (e) {
        if (!cancelled) {
          setSaveError(e instanceof Error ? e.message : "Couldn’t load your workspace.");
          setSaveStatus("error");
          setReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sb, userId, workspace]);

  const persist = useCallback(
    (prev: StudioState, next: StudioState) => {
      const changes = changesBetween(prev, next, userId);
      const renamed = prev.workspace !== next.workspace;
      if (!changes.length && !renamed) return;
      setSaveStatus("saving");
      queue.current = queue.current.then(async () => {
        try {
          for (const ch of changes) {
            if (ch.upserts.length) {
              const { error } = await sb.from(ch.table).upsert(ch.upserts, { onConflict: "owner,id" });
              if (error) throw error;
            }
            if (ch.deletes.length) {
              const { error } = await sb.from(ch.table).delete().eq("owner", userId).in("id", ch.deletes);
              if (error) throw error;
            }
          }
          if (renamed) {
            const { error } = await sb.from("mira_accounts").update({ workspace: next.workspace }).eq("id", userId);
            if (error) throw error;
          }
          setSaveError(null);
          setSaveStatus("saved");
        } catch (e) {
          setSaveError(e instanceof Error ? e.message : "Couldn’t save the last change.");
          setSaveStatus("error");
        }
      });
    },
    [sb, userId],
  );

  const dispatch = useCallback(
    (action: StudioAction, by: Activity["by"] = "team") => {
      if (action.type === "navigate") {
        router.push(action.path);
        return;
      }
      const prev = stateRef.current;
      const next = reduce(prev, action, by);
      stateRef.current = next;
      rawDispatch({ action: { type: "replace_state", state: next }, by });
      persist(prev, next);
    },
    [router, persist],
  );

  const apply = useCallback(
    (actions: StudioAction[], by: Activity["by"] = "agent") => {
      for (const a of actions) dispatch(a, by);
    },
    [dispatch],
  );

  const value = useMemo(
    () => ({ state, ready, userId, dispatch, apply, saveStatus, saveError }),
    [state, ready, userId, dispatch, apply, saveStatus, saveError],
  );
  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside StudioProvider");
  return ctx;
}
