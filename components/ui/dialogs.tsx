"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Info, X } from "lucide-react";

type ConfirmOpts = { title: string; body?: string; confirmLabel?: string; danger?: boolean };
type PromptOpts = { title: string; body?: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string; danger?: boolean };
type ToastKind = "ok" | "err" | "info";

type Pending =
  | { kind: "confirm"; opts: ConfirmOpts; resolve: (v: boolean) => void }
  | { kind: "prompt"; opts: PromptOpts; resolve: (v: string | null) => void };

type Ctx = {
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
  prompt: (opts: PromptOpts) => Promise<string | null>;
  toast: (text: string, kind?: ToastKind) => void;
};

const DialogContext = createContext<Ctx | null>(null);

export function useDialogs() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialogs must be used inside DialogProvider");
  return ctx;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [value, setValue] = useState("");
  const [toasts, setToasts] = useState<{ id: number; text: string; kind: ToastKind }[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const okRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback((opts: ConfirmOpts) => new Promise<boolean>((resolve) => setPending({ kind: "confirm", opts, resolve })), []);
  const prompt = useCallback(
    (opts: PromptOpts) =>
      new Promise<string | null>((resolve) => {
        setValue(opts.initial ?? "");
        setPending({ kind: "prompt", opts, resolve });
      }),
    [],
  );
  const toast = useCallback((text: string, kind: ToastKind = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "err" ? 6000 : 3200);
  }, []);

  const close = useCallback(
    (ok: boolean) => {
      if (!pending) return;
      if (pending.kind === "confirm") pending.resolve(ok);
      else pending.resolve(ok ? value : null);
      setPending(null);
    },
    [pending, value],
  );

  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => (pending.kind === "prompt" ? inputRef.current?.focus() : okRef.current?.focus()), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [pending, close]);

  return (
    <DialogContext.Provider value={{ confirm, prompt, toast }}>
      {children}
      {pending && (
        <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
          <form
            className="modal dlg"
            role="alertdialog"
            aria-label={pending.opts.title}
            onSubmit={(e) => {
              e.preventDefault();
              close(true);
            }}
          >
            <span className={`dlg-icon ${pending.opts.danger ? "danger" : ""}`}>{pending.opts.danger ? <AlertTriangle size={20} /> : <Info size={20} />}</span>
            <h3>{pending.opts.title}</h3>
            {pending.opts.body && <p>{pending.opts.body}</p>}
            {pending.kind === "prompt" && (
              <label className="dlg-field">
                {pending.opts.label && <span>{pending.opts.label}</span>}
                <textarea
                  ref={inputRef}
                  className="inp"
                  rows={3}
                  value={value}
                  placeholder={pending.opts.placeholder}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      close(true);
                    }
                  }}
                />
              </label>
            )}
            <div className="modal-foot">
              <button type="button" className="btn-s" onClick={() => close(false)}>
                Cancel
              </button>
              <button ref={okRef} className={`btn-s ${pending.opts.danger ? "danger-solid" : "dark"}`}>
                {pending.opts.confirmLabel ?? "OK"}
              </button>
            </div>
          </form>
        </div>
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.kind === "ok" ? <Check size={15} /> : t.kind === "err" ? <AlertTriangle size={15} /> : <Info size={15} />}
            <span>{t.text}</span>
            <button aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </DialogContext.Provider>
  );
}
