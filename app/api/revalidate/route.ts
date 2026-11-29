import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { supabaseAsUser } from "@/lib/supabase";

/** Called by MIRΛ Admin after saving website content or a blog story so the public pages update immediately. */
export async function POST(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { data, error } = await supabaseAsUser(token).rpc("is_superadmin");
  if (error || data !== true) return NextResponse.json({ error: "Not an administrator" }, { status: 403 });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
