"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Images, Trash2, Upload } from "lucide-react";
import { useStudio } from "@/lib/studio/store";
import { uid } from "@/lib/studio/meta";
import { Empty, PageHead } from "@/components/studio/ui";

async function shrink(file: File, max = 1080) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * s);
    c.height = Math.round(img.height * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function LibraryPage() {
  const { state, dispatch } = useStudio();
  const [clientId, setClientId] = useState("all");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const items = state.media.filter((m) => clientId === "all" || m.clientId === clientId);
  const cname = (id: string | null) => state.clients.find((c) => c.id === id)?.name ?? "Shared";

  async function add(files: FileList | null) {
    if (!files) return;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) continue;
      const url = await shrink(f);
      dispatch({ type: "add_media", item: { id: uid("me"), url, name: f.name, clientId: clientId === "all" ? null : clientId, addedAt: new Date().toISOString() } });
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
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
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
        <Upload size={18} /> Drop images here or click to upload — they’re resized to 1080 px for social.
      </div>

      {items.length === 0 ? (
        <Empty icon={<Images size={22} />} title="No media yet" text="Upload creatives to reuse them in posts." />
      ) : (
        <div className="lib-grid">
          {items.map((m) => (
            <figure key={m.id} className="lib-item">
              <img src={m.url} alt={m.name} loading="lazy" />
              <figcaption>
                <span title={m.name}>{m.name}</span>
                <small>{cname(m.clientId)}</small>
              </figcaption>
              <div className="lib-actions">
                <Link href={`/mirastudio/compose${m.clientId ? `?client=${m.clientId}` : ""}`} className="btn-s sm">
                  Use
                </Link>
                <button className="icon-btn sm light" aria-label="Delete" onClick={() => confirm("Delete this file?") && dispatch({ type: "delete_media", id: m.id })}>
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
