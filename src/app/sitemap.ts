import type { MetadataRoute } from "next";
import { SITE } from "@/platform/config";

const PAGES = ["", "/daily", "/explore", "/leaderboards", "/leagues", "/archive", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE.publicUrl) return [];
  const base = SITE.publicUrl.replace(/\/$/, "");
  return PAGES.map((p) => ({ url: `${base}${p}`, changeFrequency: p === "/daily" || p === "" ? "daily" : "weekly" }));
}
