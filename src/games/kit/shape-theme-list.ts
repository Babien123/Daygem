import type { GameTheme } from "@/platform/types";

/**
 * Continent themes for the country-shape games (Outline, Shape Rush). They draw from the 102
 * shapes in countries.json, which has too few Oceania and North American countries for their own
 * theme, so the Americas are one theme and Oceania is left out (it stays in World).
 */
export const SHAPE_THEMES = [
  { id: "world", label: "World", blurb: "Every country" },
  { id: "europe", label: "Europe" },
  { id: "asia", label: "Asia" },
  { id: "africa", label: "Africa" },
  { id: "americas", label: "Americas", blurb: "North and South" },
] as const satisfies readonly GameTheme[];
