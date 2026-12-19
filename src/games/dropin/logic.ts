import dropinData from "@/games/data/dropin.json";
import { kmBetween, WORLD } from "@/games/kit/atlas";
import { mapProjection } from "@/games/pinpoint/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Drop In: drag a country's shape back onto a borderless map. Shapes are each country's main
 * landmass in world.json map units (scripts/build-geo-extra.mjs), so the piece is exactly the size
 * of its hole. Islands are left out: the coastline would give them away.
 */

export interface Piece {
  name: string;
  label: string;
  cont: string;
  area: number;
  /** SVG path in world map units, at the true position */
  d: string;
  /** centroid of the main landmass, map units */
  c: [number, number];
  box: [number, number, number, number];
}
type Box = [number, number, number, number];

export const PIECES = dropinData as Piece[];
export const ROUNDS = 7;
export const ROUND_MS = 20_000;
/** View shape (width / height) the stage uses on every screen. */
export const ASPECT = 1.6;
export const ACCURACY_MAX = 500;
export const SPEED_MAX = 300;
export const ON_TARGET_KM = 150;
export const PERFECT_KM = 40;
const SOFT_KM = 25;
const ZERO_KM = 1_500;
/** Minimum area per round (km²): big and easy first. */
const TIERS = [1_500_000, 900_000, 550_000, 350_000, 220_000, 120_000, 0];

const proj = mapProjection();

export interface Round {
  index: number;
  piece: Piece;
  /** The map window, in world units. */
  view: Box;
  /** Where the piece's centroid starts, in world units. */
  start: [number, number];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`dropin:${seed}`);
  const used = new Set<string>();
  const conts: string[] = [];
  return TIERS.map((min, index) => {
    const band = PIECES.filter((p) => p.area >= min && !used.has(p.name) && (index === 0 || p.area < (TIERS[index - 1] ?? Infinity) * 1.6));
    // Spread rounds over continents: avoid the last two rounds' continents when we can.
    const fresh = band.filter((p) => !conts.slice(-2).includes(p.cont));
    const piece = rng.pick(fresh.length ? fresh : band);
    used.add(piece.name);
    conts.push(piece.cont);
    const [x0, y0, x1, y1] = piece.box;
    const w = Math.min(560, Math.max(150, (x1 - x0) * 3.4, (y1 - y0) * 3.4 * ASPECT));
    const h = w / ASPECT;
    // Off-centre, so the middle of the screen is never the answer.
    const cx = (x0 + x1) / 2 + rng.range(-0.22, 0.22) * w;
    const cy = (y0 + y1) / 2 + rng.range(-0.18, 0.18) * h;
    const view: Box = [clamp(cx - w / 2, 0, WORLD.width - w), clamp(cy - h / 2, 0, WORLD.height - h), w, h];
    // Start in the corner farthest from the answer.
    const corners: [number, number][] = [
      [view[0] + w * 0.17, view[1] + h * 0.2],
      [view[0] + w * 0.83, view[1] + h * 0.2],
      [view[0] + w * 0.17, view[1] + h * 0.8],
      [view[0] + w * 0.83, view[1] + h * 0.8],
    ];
    const start = corners.sort((a, b) => dist(b, piece.c) - dist(a, piece.c))[0]!;
    return { index, piece, view, start };
  });
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** km between where the piece's centroid was dropped and where it belongs. */
export function kmOff(piece: Piece, at: [number, number]): number {
  const a = proj.invert!(at);
  const b = proj.invert!(piece.c);
  if (!a || !b) return ZERO_KM * 4;
  return kmBetween(a as [number, number], b as [number, number]);
}

export interface Answer extends RoundOutcome {
  at: [number, number];
  km: number;
  moved: boolean;
  accuracyPoints: number;
  speedPoints: number;
  multiplier: number;
  onTarget: boolean;
}

export function accuracyAt(km: number): number {
  return Math.max(0, 1 - Math.log(1 + km / SOFT_KM) / Math.log(1 + ZERO_KM / SOFT_KM));
}

export function scoreDrop(r: Round, at: [number, number], moved: boolean, elapsedMs: number, streak: number): Answer {
  const km = kmOff(r.piece, at);
  const acc = moved ? accuracyAt(km) : 0;
  const accuracyPoints = Math.round(ACCURACY_MAX * acc);
  const t = Math.min(1, Math.max(0, (elapsedMs - 2500) / (ROUND_MS - 2500)));
  const speedPoints = Math.round(SPEED_MAX * (1 - t) ** 2 * acc);
  const onTarget = moved && km <= ON_TARGET_KM;
  const multiplier = onTarget ? Math.min(1.5, 1 + streak * 0.1) : 1;
  return { at, km, moved, accuracyPoints, speedPoints, multiplier, onTarget, points: Math.round((accuracyPoints + speedPoints) * multiplier), quality: acc };
}
