import type { NextConfig } from "next";
import { databaseUrl } from "./scripts/database-url.mjs";

/** Basic security headers for every page. Safe for a site with no third-party scripts yet. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Daily attempts go to the server only when the site is built with a database.
  env: { NEXT_PUBLIC_SERVER_SYNC: databaseUrl() ? "1" : "" },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
