"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Images, Loader2, Trash2, Upload } from "lucide-react";
import { isVideoUrl, removeImage, uploadImage } from "@/lib/studio/upload";
import { useDialogs } from "@/components/ui/dialogs";
import { useStudio } from "@/lib/studio/store";
import { uid } from "@/lib/studio/meta";
import { Empty, PageHead } from "@/components/studio/ui";

export default function LibraryPage() {
  const { state, dispatch, userId } = useStudio();
  const [busy, setBusy] = useState(false);
  const { confirm, toast } = useDialogs();
  const [clientId, setClientId] = useState("all");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const items = state.media.filter((m) => clientId === "all" || m.clientId === clientId);
  const cname = (id: string | null) => state.clients.find((c) => c.id === id)?.name ?? "Shared";

  async function add(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) continue;
        const url = await uploadImage(f, userId);
        dispatch({ type: "add_media", item: { id: uid("me"), url, name: f.name, clientId: clientId === "all" ? null : clientId, addedAt: new Date().toISOString() } });
      }
    } catch (e) {
      toast(e instanceof Error ? `Upload failed: ${e.message}` : "Upload failed.", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <PageHead
        eyebrow="Media library"
        title="Creatives & assets"
        actions={
          <>
            <select className="inp sel" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="all">All clients</option>
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button className="btn-s dark" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> Upload
            </button>
            <input ref={fileRef} type="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple hidden onChange={(e) => add(e.target.files)} />
          </>
        }
      />

      <div
        className={`dropzone ${drag ? "drag" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
        onClick={() => fileRef.current?.click()}
      >
        {busy ? <Loader2 size={18} className="spin" /> : <Upload size={18} />}
        {busy ? "Uploading…" : "Drop photos or videos here, or click to upload. Saved securely to your MIRΛ cloud library."}
      </div>

      {items.length === 0 ? (
        <Empty icon={<Images size={22} />} title="No media yet" text="Upload creatives to reuse them in posts." />
      ) : (
        <div className="lib-grid">
          {items.map((m) => (
            <figure key={m.id} className="lib-item">
              {isVideoUrl(m.url) ? <video src={m.url} muted playsInline preload="metadata" /> : <img src={m.url} alt={m.name} loading="lazy" />}
              <figcaption>
                <span title={m.name}>{m.name}</span>
                <small>{cname(m.clientId)}</small>
              </figcaption>
              <div className="lib-actions">
                <Link href={`/mirastudio/compose${m.clientId ? `?client=${m.clientId}` : ""}`} className="btn-s sm">
                  Use
                </Link>
                <button className="icon-btn sm light" aria-label="Delete" onClick={async () => {
                    if (!(await confirm({ title: "Delete this file?", body: "Posts that already use it keep their copy.", confirmLabel: "Delete", danger: true }))) return;
                    dispatch({ type: "delete_media", id: m.id });
                    removeImage(m.url).catch(() => {});
                  }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
