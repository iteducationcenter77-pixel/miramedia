import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The Institute Manager (static app in public/institutemanager) resolves its files relative to
  // "/institutemanager/", so trailing slashes are handled in proxy.ts instead of by Next.
  skipTrailingSlashRedirect: true,
  async headers() {
    // Same headers the Institute Manager had on its own Vercel project.
    return [
      {
        source: "/institutemanager/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/institutemanager/" },
        ],
      },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/institutemanager/verify", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
