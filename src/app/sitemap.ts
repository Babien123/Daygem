import type { MetadataRoute } from "next";
import { LIVE_GAMES } from "@/games/registry";
import { CATEGORIES, categoryHref } from "@/platform/categories";
import { SITE } from "@/platform/config";

const PAGES = ["/", "/daily", "/explore", "/leaderboards", "/leagues", "/archive", "/privacy"];

/** Every page a stranger could land on from Google: the main pages, the categories and each game. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE.publicUrl) return [];
  const base = SITE.publicUrl.replace(/\/$/, "");
  const paths = [...PAGES, ...CATEGORIES.map((c) => categoryHref(c.id)), ...LIVE_GAMES.map((g) => `/play/${g.id}`)];
  return paths.map((p) => ({ url: `${base}${p}` }));
}
