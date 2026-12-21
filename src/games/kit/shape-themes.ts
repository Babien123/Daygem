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
