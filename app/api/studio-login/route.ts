import { NextResponse } from "next/server";
import { AUTH_COOKIE, passcodeToken } from "@/lib/auth";

export async function POST(req: Request) {
  const passcode = process.env.STUDIO_PASSCODE;
  if (!passcode) return NextResponse.json({ ok: true });
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  if (typeof code !== "string" || code !== passcode) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ ok: false, error: "That passcode isn’t right." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, await passcodeToken(passcode), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(AUTH_COOKIE);
  return res;
}
