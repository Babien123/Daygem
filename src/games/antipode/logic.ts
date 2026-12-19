import antipodes from "@/games/data/antipode.json";
import { CITIES, type City, distanceKm } from "@/games/pinpoint/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Antipode: a city on the map; tap the point on the exact opposite side of the globe.
 * Where each antipode lands (a country, or open ocean and the nearest land) is measured on
 * Natural Earth 1:50m by scripts/build-geo-extra.mjs.
 */

export interface AntipodeFact {
  name: string;
  /** [lon, lat] of the antipode */
  a: [number, number];
  /** Country the antipode falls in, or null for open water. */
  land: string | null;
  near?: string;
  nearKm?: number;
}

const FACTS = new Map((antipodes as AntipodeFact[]).map((f) => [f.name, f]));

export const ROUNDS = 6;
export const ROUND_MS = 15_000;
export const ACCURACY_MAX = 500;
export const SPEED_MAX = 300;
export const ON_TARGET_KM = 500;
const SOFT_KM = 60;
const ZERO_KM = 3_000;

export interface Round {
  index: number;
  city: City;
  fact: AntipodeFact;
}

/** The exact antipode, [lon, lat]. */
export const antipodeOf = (c: City): [number, number] => [c.lon > 0 ? c.lon - 180 : c.lon + 180, -c.lat];

export function createRounds(seed: string): Round[] {
  const rng = createRng(`antipode:${seed}`);
  const usable = CITIES.filter((c) => FACTS.has(c.name) && c.tier <= 2);
  // Two famous cities whose antipode is on land open the game (the "wow, Spain is opposite New Zealand" moment).
  const landFirst = rng.shuffle(usable.filter((c) => FACTS.get(c.name)!.land && FACTS.get(c.name)!.land !== "Antarctica"));
  const picked: City[] = [];
  const countries = new Set<string>();
  const take = (pool: City[]) => {
    for (const c of pool)
      if (!countries.has(c.country)) {
        picked.push(c);
        countries.add(c.country);
        return;
      }
  };
  take(landFirst);
  take(landFirst);
  const rest = rng.shuffle(usable);
  while (picked.length < ROUNDS) take(rest.filter((c) => !picked.includes(c)));
  return picked.map((city, index) => ({ index, city, fact: FACTS.get(city.name)! }));
}

export interface Answer extends RoundOutcome {
  pin: [number, number] | null;
  km: number | null;
  accuracyPoints: number;
  speedPoints: number;
  multiplier: number;
  onTarget: boolean;
}

export function accuracyAt(km: number): number {
  return Math.max(0, 1 - Math.log(1 + km / SOFT_KM) / Math.log(1 + ZERO_KM / SOFT_KM));
}

export function scoreAnswer(r: Round, pin: [number, number] | null, elapsedMs: number, streak: number): Answer {
  if (!pin) return { pin, km: null, accuracyPoints: 0, speedPoints: 0, multiplier: 1, onTarget: false, points: 0, quality: 0 };
  const km = distanceKm(pin, antipodeOf(r.city));
  const acc = accuracyAt(km);
  const accuracyPoints = Math.round(ACCURACY_MAX * acc);
  const t = Math.min(1, Math.max(0, (elapsedMs - 2000) / (ROUND_MS - 2000)));
  const speedPoints = Math.round(SPEED_MAX * (1 - t) ** 2 * acc);
  const onTarget = km <= ON_TARGET_KM;
  const multiplier = onTarget ? Math.min(1.5, 1 + streak * 0.1) : 1;
  return { pin, km, accuracyPoints, speedPoints, multiplier, onTarget, points: Math.round((accuracyPoints + speedPoints) * multiplier), quality: acc };
}

export function onTargetStreak(answers: readonly Answer[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i]!.onTarget; i--) n++;
  return n;
}

/** "In Argentina" / "Open ocean, 640 km from New Zealand" */
export function whereText(f: AntipodeFact): string {
  if (f.land === "Antarctica") return "In Antarctica";
  if (f.land) return `In ${f.land}`;
  if (f.near && f.nearKm != null) return f.near === "Antarctica" ? `Open ocean, ${f.nearKm.toLocaleString("en-US")} km off Antarctica` : `Open ocean, ${f.nearKm.toLocaleString("en-US")} km from ${f.near}`;
  return "Open ocean";
}
