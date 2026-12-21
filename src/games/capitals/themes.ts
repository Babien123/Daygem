import type { GameTheme } from "@/platform/types";

/** Free-play themes: whole world (the daily), or one region. Oceania (5 countries) stays in World. */
export const CAPITAL_THEMES = [
  { id: "world", label: "World", blurb: "Every region" },
  { id: "europe", label: "Europe" },
  { id: "asia", label: "Asia" },
  { id: "mideast", label: "Middle East" },
  { id: "africa", label: "Africa" },
  { id: "americas", label: "Americas", blurb: "North and South" },
] as const satisfies readonly GameTheme[];
