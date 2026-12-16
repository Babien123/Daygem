import { kmBetween } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { CITIES, type City } from "@/games/pinpoint/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Heading: standing in one city, which way is the other? Aim the compass.
 * The answer is the rhumb line: the one steady compass heading that gets you there,
 * which is also the straight line between them on an ordinary (Mercator) map.
 */

export const ROUNDS = 6;
export const ROUND_MS = 15_000;
export const ACCURACY_MAX = 500;
export const SPEED_MAX = 250;
/** Off by this many degrees or more scores nothing. */
export const ZERO_DEG = 50;
/** Within this, the combo keeps going. */
export const ON_TARGET_DEG = 10;
const SPEED: SpeedCurve = { max: SPEED_MAX, windowMs: ROUND_MS, fastestMs: 1500, power: 1.3 };

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2));
/** Longitude gap from a to b, the short way round, in degrees (-180..180]. */
const dLon = (a: number, b: number) => {
  let d = b - a;
  while (d > 180) d -= 360;
  while (d <= -180) d += 360;
  return d;
};

/** Compass heading (0 = north, clockwise) of the rhumb line from a to b. */
export function rhumbBearing(a: City, b: City): number {
  const t = deg(Math.atan2(rad(dLon(a.lon, b.lon)), mercY(b.lat) - mercY(a.lat)));
  return (t + 360) % 360;
}

/** Points along the rhumb line, [lon, lat], for drawing on the map. */
export function rhumbPoints(a: City, b: City, steps = 40): [number, number][] {
  const dl = dLon(a.lon, b.lon);
  const y0 = mercY(a.lat);
  const y1 = mercY(b.lat);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const lat = deg(2 * Math.atan(Math.exp(y0 + (y1 - y0) * t)) - Math.PI / 2);
    let lon = a.lon + dl * t;
    if (lon > 180) lon -= 360;
    if (lon < -180) lon += 360;
    return [lon, lat];
  });
}

/** Smallest angle between two headings, 0..180. */
export function angleGap(a: number, b: number): number {
  const d = Math.abs(((a - b) % 360) + 360) % 360;
  return d > 180 ? 360 - d : d;
}

export interface Round {
  index: number;
  from: City;
  to: City;
  bearing: number;
  km: number;
}

const TIERS: [number, number][] = [
  [1, 1],
  [1, 1],
  [1, 2],
  [2, 2],
  [2, 3],
  [3, 3],
];

export function createRounds(seed: string): Round[] {
  const rng = createRng(`heading:${seed}`);
  const used = new Set<string>();
  const headings: number[] = [];
  return TIERS.map(([fromTier, toTier], index) => {
    for (let attempt = 0; attempt < 20_000; attempt++) {
      const from = rng.pick(CITIES);
      const to = rng.pick(CITIES);
      if (from.tier > Math.max(fromTier, 1) + (index > 2 ? 1 : 0) || to.tier !== toTier) continue;
      if (from.country === to.country || used.has(from.name) || used.has(to.name)) continue;
      const k = kmBetween([from.lon, from.lat], [to.lon, to.lat]);
      if (k < 1200 || k > 9000) continue;
      const b = rhumbBearing(from, to);
      // Spread the day's answers around the compass.
      if (headings.some((h) => angleGap(h, b) < 35) && attempt < 15_000) continue;
      used.add(from.name).add(to.name);
      headings.push(b);
      return { index, from, to, bearing: b, km: Math.round(k) };
    }
    throw new Error(`heading: no round ${index}`);
  });
}

export interface Answer extends RoundOutcome {
  aim: number | null;
  err: number | null;
  accuracyPoints: number;
  speedPoints: number;
  multiplier: number;
  onTarget: boolean;
}

export function accuracyAt(err: number): number {
  return Math.max(0, 1 - err / ZERO_DEG) ** 1.4;
}

export function scoreAim(r: Round, aim: number | null, ms: number, streak: number): Answer {
  if (aim === null) return { aim, err: null, accuracyPoints: 0, speedPoints: 0, multiplier: 1, onTarget: false, points: 0, quality: 0 };
  const exact = angleGap(aim, r.bearing);
  const err = Math.round(exact);
  const acc = accuracyAt(exact);
  const onTarget = exact <= ON_TARGET_DEG;
  const accuracyPoints = Math.round(ACCURACY_MAX * acc);
  const speedPoints = Math.round(speedBonus(ms, SPEED) * acc);
  const multiplier = onTarget ? comboMultiplier(streak) : 1;
  return { aim, err, accuracyPoints, speedPoints, multiplier, onTarget, points: Math.round((accuracyPoints + speedPoints) * multiplier), quality: acc };
}

export const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const compassWord = (b: number) => COMPASS[Math.round(b / 45) % 8]!;
