import type { MetadataRoute } from "next";
import { SITE } from "@/platform/config";

/**
 * Search engines may index the site only once the real domain is set (NEXT_PUBLIC_SITE_URL).
 * Test addresses like daygem-xyz.vercel.app stay out of Google until then.
 */
export default function robots(): MetadataRoute.Robots {
  if (!SITE.publicUrl) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${SITE.publicUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
