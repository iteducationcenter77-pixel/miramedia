import { NextResponse, type NextRequest } from "next/server";

const IM = "/institutemanager";
// Clean URLs of the Institute Manager, exactly as on its original Vercel project.
const IM_PAGES: Record<string, string> = {
  [`${IM}/`]: `${IM}/index.html`,
  [`${IM}/verify`]: `${IM}/verify.html`,
  [`${IM}/verify/`]: `${IM}/verify.html`,
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Institute Manager ──
  if (pathname === IM || pathname.startsWith(`${IM}/`)) {
    if (pathname === IM) {
      return NextResponse.redirect(new URL(`${IM}/${request.nextUrl.search}`, request.url), 308);
    }
    // One admin for everything: the company control centre.
    if (pathname === `${IM}/admin` || pathname === `${IM}/admin/` || pathname === `${IM}/admin.html`) {
      return NextResponse.redirect(new URL("/admin", request.url), 308);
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

  return NextResponse.next();
}

export const config = {
  // Skip Next internals and static files (anything with a dot), but always include the Institute Manager.
  matcher: ["/institutemanager", "/institutemanager/:path*", "/((?!_next/|.*\\.).*)"],
};
