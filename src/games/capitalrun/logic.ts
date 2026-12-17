import { COUNTRIES as CAPITALS } from "@/games/capitals/data";
import { ATLAS, ATLAS_BY_NAME, type AtlasCountry, kmBetween } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Capital Run: a road trip by capitals. From where you are, the next stop is the capital of a
 * country next door. Four capitals to pick from; only one is across a border.
 * Borders come from the map (kit/atlas), capitals from the Capitals game.
 */

export const HOPS = 8;
export const HOP_MS = 10_000;
export const SPEED: SpeedCurve = { max: 150, windowMs: HOP_MS, fastestMs: 900, power: 1.5 };

export interface Stop {
  country: AtlasCountry;
  capital: string;
}

const SKIP = new Set(["W. Sahara", "Somaliland", "Kosovo", "N. Cyprus", "Palestine"]);
const labelToName = new Map(ATLAS.map((c) => [c.label, c.name]));
/** Every country with a known capital, keyed by atlas name. */
export const STOPS: Map<string, Stop> = new Map(
  CAPITALS.flatMap((c): [string, Stop][] => {
    const name = ATLAS_BY_NAME.has(c.name) ? c.name : labelToName.get(c.name);
    const country = name ? ATLAS_BY_NAME.get(name) : undefined;
    return country && !SKIP.has(country.name) ? [[country.name, { country, capital: c.capital }]] : [];
  }),
);

const neighbours = (s: Stop) => s.country.nb.flatMap((n) => (STOPS.has(n) ? [STOPS.get(n)!] : []));

export interface Hop {
  index: number;
  from: Stop;
  to: Stop;
  /** Four capitals, `to` among them; the others don't border `from`. */
  options: Stop[];
}

export function createRun(seed: string): Hop[] {
  const rng = createRng(`capitalrun:${seed}`);
  const starts = [...STOPS.values()].filter((s) => neighbours(s).length >= 2);
  for (let attempt = 0; attempt < 5000; attempt++) {
    let at = rng.pick(starts);
    const path = [at];
    while (path.length <= HOPS) {
      const next = neighbours(at).filter((n) => !path.includes(n));
      if (!next.length) break;
      // Prefer stops that don't lead into a dead end.
      const open = next.filter((n) => neighbours(n).some((m) => !path.includes(m) && m !== n));
      at = rng.pick(open.length && path.length < HOPS ? open : next);
      path.push(at);
    }
    if (path.length <= HOPS) continue;
    return path.slice(0, HOPS).map((from, index) => {
      const to = path[index + 1]!;
      const nb = new Set(from.country.nb);
      // Decoys: nearby capitals that are NOT across a border (so a map in your head is what wins).
      const decoys = rng
        .shuffle([...STOPS.values()].filter((s) => s !== from && s !== to && !nb.has(s.country.name) && !path.slice(0, index + 1).includes(s)))
        .sort((a, b) => kmBetween(a.country.c, from.country.c) - kmBetween(b.country.c, from.country.c))
        .slice(0, 6);
      const options = rng.shuffle([to, ...rng.shuffle(decoys).slice(0, 3)]);
      return { index, from, to, options };
    });
  }
  throw new Error("capitalrun: no route");
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  correct: boolean;
  speed: number;
  multiplier: number;
}

export function scoreHop(h: Hop, picked: string | null, ms: number, streak: number): Answer {
  const correct = picked === h.to.capital;
  if (!correct) return { picked, correct, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, correct, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
