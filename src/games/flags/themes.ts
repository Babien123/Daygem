import type { GameTheme } from "@/platform/types";
import { FLAG_COUNTRIES, type FlagCountry, LOOKALIKES } from "./data";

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

const inLookalikes = new Set(LOOKALIKES.flat());

/** The countries a theme draws from. Unknown ids fall back to the whole world. */
export function themePool(theme: string | undefined): FlagCountry[] {
  switch (theme) {
    case "europe":
    case "asia":
    case "africa":
    case "north-america":
    case "south-america":
    case "oceania":
      return FLAG_COUNTRIES.filter((c) => c.region === theme);
    case "islands":
      return FLAG_COUNTRIES.filter((c) => c.island);
    case "lookalikes":
      return FLAG_COUNTRIES.filter((c) => inLookalikes.has(c.c));
    default:
      return [...FLAG_COUNTRIES];
  }
}

export const themeLabel = (theme: string | undefined) => FLAG_THEMES.find((t) => t.id === theme)?.label ?? "World";

/** Countries whose flags look like this one's (not including itself). */
export function lookalikesOf(c: FlagCountry): string[] {
  const out = new Set<string>();
  for (const g of LOOKALIKES) if (g.includes(c.c)) for (const x of g) if (x !== c.c) out.add(x);
  return [...out];
}
