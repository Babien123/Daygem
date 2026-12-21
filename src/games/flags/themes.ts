import { FLAG_COUNTRIES, type FlagCountry, LOOKALIKES } from "./data";

export { FLAG_THEMES, type FlagThemeId } from "./theme-list";
import { FLAG_THEMES } from "./theme-list";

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
