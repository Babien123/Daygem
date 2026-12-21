import { ATLAS } from "@/games/kit/atlas";

const CONT = new Map(ATLAS.map((c) => [c.name, c.cont as string]));
/** Countries the atlas leaves without a continent (transcontinental or overseas). */
const EXTRA: Record<string, string[]> = { Russia: ["europe", "asia"], Turkey: ["asia"], Kazakhstan: ["asia"], Greenland: ["americas"] };

/** Is this country (by world-map name) part of the theme? World and unknown ids take everything. */
export function inShapeTheme(name: string, theme: string | undefined): boolean {
  if (!theme || theme === "world") return true;
  if (EXTRA[name]) return EXTRA[name]!.includes(theme);
  const c = CONT.get(name) ?? "";
  if (theme === "americas") return c === "North America" || c === "South America";
  return c.toLowerCase() === theme;
}

/** True when the run uses the default (World) content, so dailies stay exactly as they were. */
export const isWorld = (theme: string | undefined) => !theme || theme === "world";

/** Places the atlas gives no continent, by country label (Russia is split at the Urals by longitude). */
const CITY_EXTRA: Record<string, string> = { Turkey: "asia", Kazakhstan: "asia", Georgia: "asia", Azerbaijan: "asia", Armenia: "asia", Singapore: "asia", Greenland: "americas", "New Caledonia": "oceania" };
const CONT_BY_LABEL = new Map<string, string>();
for (const c of ATLAS) {
  CONT_BY_LABEL.set(c.name, c.cont);
  CONT_BY_LABEL.set(c.label, c.cont);
}

/** Is a city (country label + longitude) in the theme? Used by Due North. */
export function cityInTheme(city: { country: string; lon: number }, theme: string | undefined): boolean {
  if (isWorld(theme)) return true;
  const cont = city.country === "Russia" ? (city.lon < 60 ? "europe" : "asia") : (CITY_EXTRA[city.country] ?? (CONT_BY_LABEL.get(city.country) ?? "").toLowerCase());
  if (theme === "americas") return cont === "north america" || cont === "south america" || cont === "americas";
  return cont === theme;
}
