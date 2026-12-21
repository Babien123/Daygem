import type { GameTheme } from "@/platform/types";

/**
 * Themes for the flag games: which flags a run draws from. The first one (World) is the default
 * and the only one a daily uses; free play lets the player pick.
 */
export const FLAG_THEMES = [
  { id: "world", label: "World", blurb: "Every country" },
  { id: "europe", label: "Europe", blurb: "45 flags" },
  { id: "asia", label: "Asia", blurb: "Incl. the Middle East" },
  { id: "africa", label: "Africa", blurb: "54 flags" },
  { id: "north-america", label: "North America", blurb: "Incl. the Caribbean" },
  { id: "south-america", label: "South America", blurb: "12 flags" },
  { id: "oceania", label: "Oceania", blurb: "14 flags" },
  { id: "islands", label: "Islands", blurb: "Island nations" },
  { id: "lookalikes", label: "Lookalikes", blurb: "Flags people mix up" },
] as const satisfies readonly GameTheme[];

export type FlagThemeId = (typeof FLAG_THEMES)[number]["id"];
