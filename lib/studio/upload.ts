"use client";

import { supabaseBrowser } from "@/lib/supabase";
import { uid } from "./meta";

const BUCKET = "mira-media";

async function shrink(file: File, max = 1600): Promise<Blob> {
  if (file.type === "image/gif") return file; // keep animation
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn’t read image"))), "image/jpeg", 0.86));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Resizes an image and stores it in Supabase Storage under the user's own folder. Returns its public URL. */
export async function uploadImage(file: File, userId: string): Promise<string> {
  const blob = await shrink(file);
  const ext = blob.type === "image/gif" ? "gif" : "jpg";
  const path = `${userId}/${uid("img")}.${ext}`;
  const sb = supabaseBrowser();
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || "image/jpeg", upsert: false });
  if (error) throw error;
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Removes a file uploaded by uploadImage (ignored for built-in sample images). */
export async function removeImage(url: string) {
  const marker = `/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  if (i < 0) return;
  await supabaseBrowser().storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + marker.length))]);
}
