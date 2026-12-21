import { geoDistance } from "d3-geo";
import citiesData from "@/games/data/cities.json";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Daylight: the world at one real moment, with the night side drawn on the map.
 * A city comes up; is the sun up there right now? The map shows the shadow, not the city,
 * so you have to know where the city is, and the seasons make the far north and south sneaky.
 *
 * The clock runs (one hour every 12 seconds), so the shadow slides west while you play.
 * Every few seconds the world jumps to a new date and time.
 *
 * Sun position: the standard low-precision solar formulas (Astronomical Almanac / NOAA),
 * good to about 0.01°. "Day" means the centre of the sun is above the horizon.
 * Every city asked is at least MARGIN_DEG away from that line for the whole moment,
 * so no call ever comes down to a few kilometres.
 */

export interface City {
  name: string;
  country: string;
  lat: number;
  lon: number;
  tier: 1 | 2 | 3;
}

export const CITIES = citiesData as City[];

export const GAME_MS = 45_000;
/** Real time a moment stays on before the next question moves to a new one. */
export const MOMENT_MS = 8_000;
/** Simulated ms per real ms: one hour every 12 seconds. */
export const SIM_RATE = 300;
export const PENALTY_MS = 1_300;
export const MARGIN_DEG = 7;
const MOMENTS = 9;
const PER_MOMENT = 10;
const YEAR = 2026;

const RAD = Math.PI / 180;
const norm180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** The point where the sun is straight overhead at a UTC time: [lon, lat] in degrees. */
export function subsolarPoint(utcMs: number): [number, number] {
  const n = utcMs / 86_400_000 + 2440587.5 - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  return [norm180(ra / RAD - gmst), decl / RAD];
}

/** Angle (degrees) between a place and the subsolar point: under 90 means the sun is up. */
export function sunAngle(lonLat: [number, number], utcMs: number): number {
  return geoDistance(lonLat, subsolarPoint(utcMs)) / RAD;
}

export const isDay = (lonLat: [number, number], utcMs: number) => sunAngle(lonLat, utcMs) < 90;

export interface Card {
  city: City;
  day: boolean;
}

export interface Moment {
  /** UTC time when the moment comes up. */
  startUtc: number;
  cards: Card[];
}

/** Sim time `realMs` into a moment (the clock stops at the end of the moment's window). */
export function simUtc(m: Moment, realMs: number): number {
  return m.startUtc + Math.min(MOMENT_MS, Math.max(0, realMs)) * SIM_RATE;
}

/** Smallest distance (degrees) from the day/night line over the whole moment window. */
export function marginOver(c: City, startUtc: number): number {
  let min = Infinity;
  for (let i = 0; i <= 4; i++) min = Math.min(min, Math.abs(sunAngle([c.lon, c.lat], startUtc + (MOMENT_MS * SIM_RATE * i) / 4) - 90));
  return min;
}

/** Days of the year near the solstices give polar day and polar night; others are spread out. */
function pickDay(rng: ReturnType<typeof createRng>, i: number): number {
  if (i % 3 === 1) return 172 + rng.int(-24, 24); // around 21 June
  if (i % 3 === 2) return 355 + rng.int(-24, 10); // around 21 December
  return rng.int(1, 365);
}

export function createMoments(seed: string): Moment[] {
  const rng = createRng(`daylight:${seed}`);
  const used = new Set<string>();
  const moments: Moment[] = [];
  for (let i = 0; i < MOMENTS; i++) {
    const day = pickDay(rng, i);
    const minute = rng.int(0, 24 * 12 - 1) * 5;
    const startUtc = Date.UTC(YEAR, 0, 1) + (day - 1) * 86_400_000 + minute * 60_000;
    const maxTier = i === 0 ? 1 : i === 1 ? 2 : 3;
    const ok = CITIES.filter((c) => c.tier <= maxTier && marginOver(c, startUtc) >= MARGIN_DEG);
    const split = (xs: City[]) => [xs.filter((c) => isDay([c.lon, c.lat], startUtc)), xs.filter((c) => !isDay([c.lon, c.lat], startUtc))] as const;
    const [dayAll, nightAll] = split(ok);
    // Prefer cities not asked yet; fall back to repeats if a side runs dry.
    const fresh = (xs: City[]) => rng.shuffle(xs.filter((c) => !used.has(c.name))).concat(rng.shuffle(xs.filter((c) => used.has(c.name))));
    const days = fresh(dayAll);
    const nights = fresh(nightAll);
    const cards: Card[] = [];
    for (let j = 0; j < PER_MOMENT && (days.length || nights.length); j++) {
      // A coin toss, but never more than three of the same answer in a row.
      const lastThree = cards.slice(-3);
      let wantDay = rng.next() < 0.5;
      if (lastThree.length === 3 && lastThree.every((c) => c.day === wantDay)) wantDay = !wantDay;
      const src = (wantDay && days.length) || !nights.length ? days : nights;
      const city = src.shift()!;
      if (cards.some((c) => c.city.name === city.name)) continue;
      used.add(city.name);
      cards.push({ city, day: src === days });
    }
    moments.push({ startUtc, cards });
  }
  return moments;
}

export const SPEED: SpeedCurve = { max: 60, windowMs: 2_800, fastestMs: 450, power: 1.5 };

export interface Answer extends RoundOutcome {
  correct: boolean;
  speed: number;
  multiplier: number;
}

/** said: true = "day" */
export function scoreCall(card: Card, said: boolean, ms: number, streak: number): Answer {
  const correct = said === card.day;
  if (!correct) return { correct, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.6 + (speed / SPEED.max) * 0.4 };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatUtc(ms: number): { date: string; time: string } {
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return { date: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`, time: `${hh}:${mm}` };
}
