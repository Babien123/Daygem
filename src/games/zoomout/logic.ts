import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import patches from "./patches.json";

/**
 * Zoom Out: the camera starts a few hundred kilometres above one spot on a country's border
 * and pulls back towards space. Name the lit country as early as you dare. One guess per country.
 *
 * Data (scripts/build-zoomout-data.mjs): every country of 28,000 km² or more, each with two
 * starting spots on its main border and a small Natural Earth 50m patch around each spot,
 * drawn over the 110m world map while the camera is still close.
 * Paths in a patch are in hundredths of a map unit (draw them inside scale(0.01)).
 */

export interface Spot {
  /** Start of the camera, in world-map units. */
  x: number;
  y: number;
  /** Visible width at the start, map units. */
  w: number;
  /** Side of the detailed square around (x, y). */
  side: number;
  land: { n: string; d: string }[];
}

export interface ZoomCountry {
  name: string;
  label: string;
  cont: string;
  area: number;
  nb: string[];
  box: [number, number, number, number];
  spots: Spot[];
}

export const POOL = patches as ZoomCountry[];
export const BY_NAME = new Map(POOL.map((c) => [c.name, c]));

export const ROUNDS = 8;
export const OPTIONS = 6;
/** Time for the camera to pull all the way back. */
export const ZOOM_MS = 16_000;
/** It then hangs there a moment before the round runs out. */
export const HOLD_MS = 2_500;
export const ROUND_MS = ZOOM_MS + HOLD_MS;
/** Visible width (map units) at the end of the zoom: about a continent and a half. */
export const END_W = 560;
export const MAP_W = 1000;
export const MAP_H = 520;

/** Big, well-known shapes first; smaller and trickier ones later. */
const AREA_BANDS: [number, number][] = [
  [700_000, 1e9],
  [400_000, 1e9],
  [250_000, 1e9],
  [150_000, 800_000],
  [100_000, 500_000],
  [60_000, 350_000],
  [28_000, 250_000],
  [28_000, 200_000],
];

export interface Round {
  index: number;
  country: ZoomCountry;
  spot: Spot;
  /** Country names (world.json keys), including the answer. */
  options: string[];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`zoomout:${seed}`);
  const used = new Set<string>();
  const usedConts: string[] = [];
  return AREA_BANDS.map(([lo, hi], index) => {
    let pool = POOL.filter((c) => c.area >= lo && c.area < hi && !used.has(c.name));
    // Don't stay on one continent for long.
    const fresh = pool.filter((c) => !usedConts.slice(-2).includes(c.cont));
    if (fresh.length >= 3) pool = fresh;
    const country = rng.pick(pool);
    used.add(country.name);
    usedConts.push(country.cont);
    const spot = rng.pick(country.spots);
    return { index, country, spot, options: pickOptions(country, rng.next.bind(rng)) };
  });
}

/** Up to two neighbours, then countries of the same continent and a similar size, shuffled. */
function pickOptions(c: ZoomCountry, rnd: () => number): string[] {
  const shuffle = <T,>(xs: T[]) => {
    const out = xs.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  };
  const picked: string[] = [];
  const add = (xs: ZoomCountry[], max: number) => {
    for (const x of xs) {
      if (picked.length >= max) break;
      if (x.name !== c.name && !picked.includes(x.name)) picked.push(x.name);
    }
  };
  const neighbours = POOL.filter((x) => c.nb.includes(x.name));
  add(shuffle(neighbours), 2);
  const ratio = (x: ZoomCountry) => Math.max(x.area, c.area) / Math.min(x.area, c.area);
  add(shuffle(POOL.filter((x) => x.cont === c.cont && ratio(x) < 4)), OPTIONS - 1);
  add(shuffle(POOL.filter((x) => x.cont === c.cont)), OPTIONS - 1);
  add(shuffle(POOL.filter((x) => ratio(x) < 3)), OPTIONS - 1);
  return shuffle([c.name, ...picked]);
}

export interface Camera {
  cx: number;
  cy: number;
  /** visible width in map units */
  w: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/** Zoom progress 0..1 at a time into the round. */
export function progressAt(ms: number): number {
  return clamp01(ms / ZOOM_MS);
}

/**
 * Where the camera is, `ms` into the round. The width grows exponentially (a steady pull-back),
 * the centre drifts from the starting spot to the middle of the country once it fits on screen.
 */
export function cameraAt(r: Round, ms: number): Camera {
  const p = progressAt(ms);
  const w0 = r.spot.w;
  const w = w0 * (END_W / w0) ** p;
  const [x0, y0, x1, y1] = r.country.box;
  const size = Math.max(x1 - x0, y1 - y0);
  const mid = [(x0 + x1) / 2, (y0 + y1) / 2];
  const k = smooth(clamp01((w - w0) / Math.max(1, size * 1.6 - w0)));
  let cx = r.spot.x + (mid[0]! - r.spot.x) * k;
  let cy = r.spot.y + (mid[1]! - r.spot.y) * k;
  // Keep the map on screen as the view gets wide.
  const half = w / 2;
  cx = Math.min(Math.max(cx, Math.min(half, MAP_W / 2)), Math.max(MAP_W - half, MAP_W / 2));
  const halfH = Math.min(w * 0.31, MAP_H / 2);
  cy = Math.min(Math.max(cy, halfH), MAP_H - halfH);
  return { cx, cy, w };
}

/** Patch opacity at a camera width: fully drawn while close, faded out before its edge shows. */
export function patchOpacity(r: Round, w: number): number {
  const a = r.spot.side * 0.55;
  const b = r.spot.side * 0.85;
  return 1 - clamp01((w - a) / (b - a));
}

/*
 * Scoring:
 *   right    60
 *   early    up to 340, by how far the camera still had to go: 340 x (1 - p)^1.4
 *   combo    x1.0 .. x1.5 for answers in a row
 * A wrong pick or running out of time scores 0 and ends the combo.
 */
export const BASE = 60;
export const EARLY_MAX = 340;

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: string | null;
  ms: number;
  early: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: string | null, ms: number, streak: number): Answer {
  const correct = picked === r.country.name;
  if (!correct) return { correct, picked, ms, early: 0, multiplier: 1, points: 0, quality: 0 };
  const p = progressAt(Math.max(0, ms - 500));
  const early = Math.round(EARLY_MAX * (1 - p) ** 1.4);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, ms, early, multiplier, points: Math.round((BASE + early) * multiplier), quality: 0.35 + 0.65 * (early / EARLY_MAX) };
}

/** A round scale-bar length (1, 2 or 5 x 10^n km) close to `km`. */
export function niceKm(km: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, km)));
  const m = km / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

export const labelOf = (name: string) => BY_NAME.get(name)?.label ?? name;
