import { geoDistance } from "d3-geo";
import warmerData from "@/games/data/warmer.json";
import { createRng } from "@/platform/rng";

/**
 * Warmer: find the hidden country. Every guess shows how far it is from the answer
 * (border to border), which way to go, and a colour from cold to hot.
 * Data: scripts/build-warmer-data.mjs (Natural Earth, same names as the world map).
 */

export interface WCountry {
  /** Key shared with the world map. */
  name: string;
  /** Shown to players. */
  label: string;
  /** Border points, [lon, lat]. */
  pts: [number, number][];
  /** Centroid, [lon, lat]. */
  c: [number, number];
  area: number;
  target: boolean;
}

export const COUNTRIES = warmerData as WCountry[];
const EARTH_R = 6371.0088;
/** Borders closer than this count as touching (the coarse map leaves small gaps). */
export const TOUCH_KM = 30;
export const MAX_GUESSES = 30;

export function pickTarget(seed: string): WCountry {
  const rng = createRng(`warmer:${seed}`);
  return rng.pick(COUNTRIES.filter((c) => c.target));
}

const distCache = new Map<string, number>();

/** Shortest great-circle distance between two countries' borders, km. 0 if they touch. */
export function borderDistanceKm(a: WCountry, b: WCountry): number {
  if (a === b) return 0;
  const key = a.name < b.name ? `${a.name}|${b.name}` : `${b.name}|${a.name}`;
  const hit = distCache.get(key);
  if (hit !== undefined) return hit;
  let best = Infinity;
  for (const p of a.pts) {
    for (const q of b.pts) {
      const d = geoDistance(p, q);
      if (d < best) best = d;
    }
  }
  const km = best * EARTH_R;
  const out = km < TOUCH_KM ? 0 : Math.round(km);
  distCache.set(key, out);
  return out;
}

/** Compass bearing from one centroid to another, degrees clockwise from north. */
export function bearing(from: [number, number], to: [number, number]): number {
  const toRad = Math.PI / 180;
  const [l1, p1] = [from[0] * toRad, from[1] * toRad];
  const [l2, p2] = [to[0] * toRad, to[1] * toRad];
  const y = Math.sin(l2 - l1) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(l2 - l1);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** 0 (far: 10,000 km or more) .. 1 (touching). Square root, so nearby differences read clearly. */
export function heatOf(km: number): number {
  return 1 - Math.sqrt(Math.min(km, 10_000) / 10_000);
}

/** Cold steel blue → amber → hot red. */
export function heatColor(heat: number): string {
  const stops: [number, [number, number, number]][] = [
    [0, [74, 98, 128]],
    [0.45, [111, 168, 220]],
    [0.7, [224, 165, 74]],
    [0.88, [229, 103, 95]],
    [1, [214, 48, 49]],
  ];
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i]!;
    const [t0, c0] = stops[i - 1]!;
    if (heat <= t1) {
      const k = (heat - t0) / (t1 - t0);
      const c = c0.map((v, j) => Math.round(v + (c1[j]! - v) * k));
      return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    }
  }
  return "rgb(214, 48, 49)";
}

export function heatWord(km: number): string {
  if (km === 0) return "Bordering!";
  if (km < 500) return "Scorching";
  if (km < 1500) return "Hot";
  if (km < 3000) return "Warm";
  if (km < 6000) return "Cool";
  return "Freezing";
}

/*
 * Scoring: the fewer guesses, the better.
 *   found on guess n   1000 x 0.9^(n-1), never below 100
 *   gave up            0
 * First guess 1000, 5 guesses 656, 10 guesses 387, 20 guesses 135.
 */
export function scoreFor(guesses: number, found: boolean): number {
  if (!found) return 0;
  return Math.max(100, Math.round(1000 * 0.9 ** (guesses - 1)));
}

/* Name matching: forgiving about case, accents and common alternative names. */
const ALIASES: Record<string, string> = {
  usa: "United States",
  us: "United States",
  america: "United States",
  "united states of america": "United States",
  uk: "United Kingdom",
  britain: "United Kingdom",
  "great britain": "United Kingdom",
  england: "United Kingdom",
  scotland: "United Kingdom",
  wales: "United Kingdom",
  holland: "Netherlands",
  "the netherlands": "Netherlands",
  "czech republic": "Czechia",
  burma: "Myanmar",
  "ivory coast": "Côte d'Ivoire",
  drc: "DR Congo",
  "democratic republic of the congo": "DR Congo",
  "congo kinshasa": "DR Congo",
  "congo brazzaville": "Congo",
  "republic of the congo": "Congo",
  uae: "United Arab Emirates",
  emirates: "United Arab Emirates",
  swaziland: "eSwatini",
  macedonia: "North Macedonia",
  "east timor": "Timor-Leste",
  "korea": "South Korea",
  "s korea": "South Korea",
  "n korea": "North Korea",
  car: "Central African Republic",
  turkiye: "Turkey",
  persia: "Iran",
  "bosnia": "Bosnia and Herzegovina",
};

export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const byLabel = new Map(COUNTRIES.map((c) => [normalize(c.label), c]));
const byName = new Map(COUNTRIES.map((c) => [normalize(c.name), c]));

/** Exact match on a name or alias, or null. */
export function findCountry(input: string): WCountry | null {
  const n = normalize(input);
  if (!n) return null;
  const alias = ALIASES[n];
  if (alias) return byLabel.get(normalize(alias)) ?? byName.get(normalize(alias)) ?? null;
  return byLabel.get(n) ?? byName.get(n) ?? null;
}

/** Suggestions while typing: names that start with the input first, then names that contain it. */
export function suggest(input: string, exclude: ReadonlySet<string>, limit = 6): WCountry[] {
  const n = normalize(input);
  if (!n) return [];
  const pool = COUNTRIES.filter((c) => !exclude.has(c.name));
  const starts = pool.filter((c) => normalize(c.label).startsWith(n) || normalize(c.label).split(" ").some((w) => w.startsWith(n)));
  const contains = pool.filter((c) => !starts.includes(c) && normalize(c.label).includes(n));
  const alias = findCountry(input);
  const list = [...(alias && !exclude.has(alias.name) && !starts.includes(alias) ? [alias] : []), ...starts, ...contains];
  return list.slice(0, limit);
}
