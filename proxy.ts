import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, passcodeToken } from "@/lib/auth";

const IM = "/institutemanager";
// Clean URLs of the Institute Manager, exactly as on its original Vercel project.
const IM_PAGES: Record<string, string> = {
  [`${IM}/`]: `${IM}/index.html`,
  [`${IM}/admin`]: `${IM}/admin.html`,
  [`${IM}/admin/`]: `${IM}/admin.html`,
  [`${IM}/verify`]: `${IM}/verify.html`,
  [`${IM}/verify/`]: `${IM}/verify.html`,
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Institute Manager ──
  if (pathname === IM || pathname.startsWith(`${IM}/`)) {
    if (pathname === IM) {
      return NextResponse.redirect(new URL(`${IM}/${request.nextUrl.search}`, request.url), 308);
    }
    const target = IM_PAGES[pathname];
    if (target) {
      return NextResponse.rewrite(new URL(target + request.nextUrl.search, request.url));
    }
    return NextResponse.next();
  }

  // Everything else keeps Next's usual "no trailing slash" URLs.
  if (pathname.length > 1 && pathname.endsWith("/") && !pathname.startsWith("/api/")) {
    return NextResponse.redirect(new URL(pathname.replace(/\/+$/, "") + request.nextUrl.search, request.url), 308);
  }

  // ── MIRΛ Studio passcode lock (only when STUDIO_PASSCODE is set) ──
  const isStudio = pathname.startsWith("/mirastudio") || pathname.startsWith("/api/agent");
  const passcode = process.env.STUDIO_PASSCODE;
  if (!isStudio || !passcode) return NextResponse.next();
  if (pathname === "/mirastudio/login") return NextResponse.next();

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
  // Skip Next internals and static files (anything with a dot), but always include the Institute Manager.
  matcher: ["/institutemanager", "/institutemanager/:path*", "/((?!_next/|.*\\.).*)"],
};
