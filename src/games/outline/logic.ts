import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { COUNTRIES, type Country } from "@/games/landmass/logic";
import { inShapeTheme, isWorld } from "@/games/kit/shape-themes";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Outline: a country's silhouette, nothing else. Which country is it?
 * Four options; the wrong ones are countries of a similar size, so size alone won't give it away.
 */

export const ROUNDS = 8;
export const ROUND_MS = 10_000;

export interface Round {
  index: number;
  country: Country;
  options: Country[];
}

/** Early rounds use big, famous shapes; later ones smaller and trickier. */
const AREA_BANDS: [number, number][] = [
  [1_000_000, 1e9],
  [1_000_000, 1e9],
  [400_000, 1e9],
  [250_000, 1_000_000],
  [150_000, 600_000],
  [100_000, 400_000],
  [40_000, 250_000],
  [20_000, 150_000],
];

export function createRounds(seed: string, theme?: string): Round[] {
  if (!isWorld(theme)) return themedRounds(seed, theme!);
  const rng = createRng(`outline:${seed}`);
  const used = new Set<string>();
  return AREA_BANDS.map(([lo, hi], index) => {
    const pool = COUNTRIES.filter((c) => c.area >= lo && c.area < hi && !used.has(c.name));
    const country = rng.pick(pool.length ? pool : COUNTRIES.filter((c) => !used.has(c.name)));
    used.add(country.name);
    const similar = COUNTRIES.filter((c) => c !== country && Math.max(c.area, country.area) / Math.min(c.area, country.area) < 2.5);
    const others = rng.shuffle(similar.length >= 3 ? similar : COUNTRIES.filter((c) => c !== country)).slice(0, 3);
    return { index, country, options: rng.shuffle([country, ...others]) };
  });
}

/**
 * A continent theme: the theme's countries sorted by size and cut into eight bands, biggest first,
 * one country from each. Decoys are the closest in size from the same theme.
 */
function themedRounds(seed: string, theme: string): Round[] {
  const rng = createRng(`outline:${theme}:${seed}`);
  const pool = COUNTRIES.filter((c) => inShapeTheme(c.name, theme)).sort((a, b) => b.area - a.area);
  const n = pool.length;
  return Array.from({ length: ROUNDS }, (_, index) => {
    const band = pool.slice(Math.floor((index * n) / ROUNDS), Math.max(Math.floor(((index + 1) * n) / ROUNDS), Math.floor((index * n) / ROUNDS) + 1));
    const country = rng.pick(band);
    const bySize = pool.filter((c) => c !== country).sort((a, b) => Math.abs(Math.log(a.area / country.area)) - Math.abs(Math.log(b.area / country.area)));
    const others = rng.shuffle(bySize.slice(0, 6)).slice(0, 3);
    return { index, country, options: rng.shuffle([country, ...others]) };
  });
}

export const SPEED: SpeedCurve = { max: 200, windowMs: ROUND_MS, fastestMs: 800, power: 1.6 };

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: string | null;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: string | null, ms: number, streak: number): Answer {
  const correct = picked === r.country.name;
  if (!correct) return { correct, picked, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
