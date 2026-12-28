import type { NextConfig } from "next";
import { databaseUrl } from "./scripts/database-url.mjs";

/** Basic security headers for every page. Safe for a site with no third-party scripts yet. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Daily attempts go to the server only when the site is built with a database.
  env: {
    NEXT_PUBLIC_SERVER_SYNC: databaseUrl() ? "1" : "",
    // Cache-buster for the pre-rendered cover images (public/covers): new value every deployment.
    NEXT_PUBLIC_COVER_VERSION: (process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36)).slice(0, 8),
  },
  // The main pages are static files; the router may reuse the copies it fetched for half an hour, so
  // changing page does not wait for the network.
  experimental: { staleTimes: { static: 1800 } },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Personal pages: nothing there for a stranger coming from Google.
      { source: "/:page(profile|report|settings|admin)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      // The home page's one true address (the other pages say theirs in their metadata, see src/platform/seo.ts).
      ...(siteUrl ? [{ source: "/", headers: [{ key: "Link", value: `<${siteUrl}/>; rel="canonical"` }] }] : []),
      // Cover URLs carry ?v=<deployment>, so browsers may keep them for good.
      { source: "/covers/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/category-art/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Gem stills rarely change: reuse for a day, refresh quietly for a week after that.
      { source: "/gems/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
