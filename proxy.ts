import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, passcodeToken } from "@/lib/auth";

/** Locks MIRΛ Studio behind STUDIO_PASSCODE when it is set. The public website is never locked. */
export async function proxy(request: NextRequest) {
  const passcode = process.env.STUDIO_PASSCODE;
  if (!passcode) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname === "/mirastudio/login" || pathname === "/api/studio-login") return NextResponse.next();

  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (token && token === (await passcodeToken(passcode))) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Studio is locked" }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/mirastudio/login";
  url.search = `?next=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/mirastudio/:path*", "/api/agent/:path*"],
};
