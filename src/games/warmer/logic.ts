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

type Rgb = [number, number, number];
/** How hot, and the colours of a tile that hot: its lit top and its deep bottom. Blue, green, gold, orange, red. */
const HEAT: [number, Rgb, Rgb][] = [
  [0, [92, 150, 255], [35, 86, 221]],
  [0.3, [48, 190, 240], [10, 108, 192]],
  [0.44, [70, 208, 134], [8, 128, 84]],
  [0.58, [248, 186, 40], [214, 118, 8]],
  [0.74, [255, 136, 50], [218, 74, 14]],
  [0.88, [255, 88, 70], [204, 34, 30]],
  [1, [255, 62, 100], [186, 10, 62]],
];

/** The two colours of a guess this hot. */
export function heatColors(heat: number): { a: string; b: string } {
  const i = Math.max(1, HEAT.findIndex(([t]) => heat <= t));
  const [t0, a0, b0] = HEAT[i - 1]!;
  const [t1, a1, b1] = HEAT[i]!;
  const f = Math.min(1, Math.max(0, (heat - t0) / (t1 - t0)));
  const mix = (p: Rgb, q: Rgb) => `rgb(${p.map((v, n) => Math.round(v + (q[n]! - v) * f)).join(", ")})`;
  return { a: mix(a0, a1), b: mix(b0, b1) };
}

/** The words for how close a guess is, from cold to hot: each is said from this distance up. */
export const HEAT_WORDS: [string, number][] = [
  ["Freezing", 6000],
  ["Cool", 3000],
  ["Warm", 1500],
  ["Hot", 500],
  ["Scorching", 1],
  ["Bordering!", 0],
];

export const heatWord = (km: number): string => HEAT_WORDS.find(([, from]) => km >= from)![0];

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
