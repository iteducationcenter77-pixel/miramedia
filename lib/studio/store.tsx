"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { useRouter } from "next/navigation";
import type { Activity, StudioAction, StudioState } from "./types";
import { seedState } from "./seed";
import { uid } from "./meta";

const KEY = "mira-studio-v1";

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
      return {
        ...state,
        clients: state.clients.map((c) => (c.id === action.id ? { ...c, ...action.patch } : c)),
      };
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
          c.id === action.clientId
            ? { ...c, accounts: [...c.accounts.filter((a) => a.platform !== action.account.platform), action.account] }
            : c,
        ),
        activity: log(state, `Linked ${action.account.platform} ${action.account.handle} to ${clientName(state, action.clientId)}`, by),
      };
    case "disconnect_account":
      return {
        ...state,
        clients: state.clients.map((c) =>
          c.id === action.clientId ? { ...c, accounts: c.accounts.filter((a) => a.id !== action.accountId) } : c,
        ),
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
    case "navigate":
      return state;
    default:
      return state;
  }
}

type Ctx = {
  state: StudioState;
  ready: boolean;
  dispatch: (action: StudioAction, by?: Activity["by"]) => void;
  apply: (actions: StudioAction[], by?: Activity["by"]) => void;
  storageWarning: string | null;
};

const StudioContext = createContext<Ctx | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [state, rawDispatch] = useReducer(
    (s: StudioState, a: { action: StudioAction; by: Activity["by"] }) => reduce(s, a.action, a.by),
    undefined,
    seedState,
  );
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StudioState;
        if (parsed && parsed.version === 1) rawDispatch({ action: { type: "replace_state", state: parsed }, by: "team" });
      }
    } catch {
      /* ignore broken storage */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    // Only save after the saved workspace has been loaded, so sample data never overwrites real work.
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      setStorageWarning(null);
    } catch {
      setStorageWarning("Browser storage is full — remove some uploaded media so new changes are saved.");
    }
  }, [state, ready]);

  const dispatch = useCallback(
    (action: StudioAction, by: Activity["by"] = "team") => {
      if (action.type === "navigate") {
        router.push(action.path);
        return;
      }
      rawDispatch({ action, by });
    },
    [router],
  );

  const apply = useCallback(
    (actions: StudioAction[], by: Activity["by"] = "agent") => {
      for (const a of actions) dispatch(a, by);
    },
    [dispatch],
  );

  const value = useMemo(() => ({ state, ready, dispatch, apply, storageWarning }), [state, ready, dispatch, apply, storageWarning]);
  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside StudioProvider");
  return ctx;
}
