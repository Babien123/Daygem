import { ATLAS } from "@/games/kit/atlas";

const ALIAS: Record<string, string> = { "Ivory Coast": "Côte d'Ivoire" };
const byLabel = new Map<string, string>();
for (const a of ATLAS) {
  byLabel.set(a.name, a.name);
  byLabel.set(a.label, a.name);
}

/** The world map's key for a flag-game country name, or undefined when it's too small for the map. */
export const atlasNameFor = (name: string) => byLabel.get(ALIAS[name] ?? name);
