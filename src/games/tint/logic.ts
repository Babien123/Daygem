import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Tint: one tile is a slightly different shade. Find it. The grid grows and the
 * difference shrinks with every find. 45 seconds on the clock; a wrong tap costs 2.
 * Colours are OKLCH, so "slightly different" means the same to the eye at every hue.
 */

export const TIME_MS = 45_000;
export const PENALTY_MS = 2_000;
export const LEVELS = 60;

export interface Level {
  level: number; // 1-based
  size: number; // grid side
  odd: number; // index of the odd tile
  l: number; // base lightness 0..1
  c: number; // chroma
  h: number; // hue deg
  delta: number; // lightness difference of the odd tile
}

export const sizeFor = (level: number) => Math.min(8, 2 + Math.floor((level - 1) / 3));
/** Lightness gap: 0.16 at the start, approaching 0.018 by level ~40. */
export const deltaFor = (level: number) => Math.max(0.018, 0.16 * 0.94 ** (level - 1));

/** Free-play levels. Normal is the daily game and must not change. */
export interface TintSettings {
  timeMs: number;
  penaltyMs: number;
  /** Lightness gap at level 1, how fast it shrinks, and its floor. */
  start: number;
  decay: number;
  floor: number;
  /** Levels per grid size step. */
  sizeStep: number;
  maxSize: number;
}
export const SETTINGS: Record<DifficultyId, TintSettings> = {
  easy: { timeMs: 60_000, penaltyMs: 1_000, start: 0.2, decay: 0.955, floor: 0.035, sizeStep: 4, maxSize: 6 },
  normal: { timeMs: TIME_MS, penaltyMs: PENALTY_MS, start: 0.16, decay: 0.94, floor: 0.018, sizeStep: 3, maxSize: 8 },
  hard: { timeMs: 40_000, penaltyMs: 3_000, start: 0.12, decay: 0.92, floor: 0.012, sizeStep: 2, maxSize: 9 },
};

export function createLevels(seed: string, difficulty: DifficultyId = "normal"): Level[] {
  const rng = createRng(difficulty === "normal" ? `tint:${seed}` : `tint:${difficulty}:${seed}`);
  const st = SETTINGS[difficulty];
  return Array.from({ length: LEVELS }, (_, i) => {
    const level = i + 1;
    const size = difficulty === "normal" ? sizeFor(level) : Math.min(st.maxSize, 2 + Math.floor((level - 1) / st.sizeStep));
    const l = rng.range(0.5, 0.72);
    const delta = difficulty === "normal" ? deltaFor(level) : Math.max(st.floor, st.start * st.decay ** (level - 1));
    return {
      level,
      size,
      odd: rng.int(0, size * size - 1),
      l,
      c: rng.range(0.08, 0.16),
      h: rng.range(0, 360),
      // Odd tile is lighter or darker at random.
      delta: rng.next() < 0.5 ? delta : -delta,
    };
  });
}

export const css = (l: number, c: number, h: number) => `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${h.toFixed(1)})`;

/** OKLCH to linear-light sRGB (Björn Ottosson's matrices). Values outside 0..1 are out of gamut. */
function oklchToLinear(l: number, c: number, h: number): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}
const inGamut = (rgb: readonly number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);
const toHex = (rgb: readonly number[]) =>
  `#${rgb
    .map((v) => {
      const x = Math.min(1, Math.max(0, v));
      const g = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
      return Math.round(g * 255).toString(16).padStart(2, "0");
    })
    .join("")}`;

/**
 * How a level's colour is shown: strong instead of greyish, and oranges and yellows light enough
 * not to turn brown. The gap in lightness is the game, and it stays exactly the same.
 */
function vivid({ l, c, h, delta }: Pick<Level, "l" | "c" | "h" | "delta">) {
  const sunny = Math.exp(-(((h - 80) / 45) ** 2));
  const light = Math.max(0.52 - Math.min(0, delta), l + 0.06 + 0.12 * sunny);
  return { l: Math.min(0.9 - Math.max(0, delta), light), c: c + 0.07, h, delta };
}

/** Deep orange and yellow are brown, and deep lime is olive. Those levels lie on raspberry red or on green instead. */
const groundHue = (h: number) => (h > 8 && h < 114 ? 8 : h >= 114 && h < 146 ? 150 : h);

/**
 * The two shades of a level as plain sRGB, and the ground they lie on. Some OKLCH colours are outside
 * what an ordinary (sRGB) phone screen can show; the browser then clips them and the odd tile can come
 * out identical to the rest. So the chroma is lowered until both shades fit, the lightness gap
 * is kept exactly, and the result is the same on every screen.
 */
export function tileColors(level: Pick<Level, "l" | "c" | "h" | "delta">): { base: string; odd: string; ground: string; deep: string } {
  const lv = vivid(level);
  const fits = (c: number) => inGamut(oklchToLinear(lv.l, c, lv.h)) && inGamut(oklchToLinear(lv.l + lv.delta, c, lv.h));
  let c = lv.c;
  if (!fits(c)) {
    let lo = 0;
    let hi = c;
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    c = lo;
  }
  // Blue, violet and red need more colour than the rest, or a deep tone of them looks grey.
  const hue = groundHue(lv.h);
  const more = 0.06 * Math.exp(-(((lv.h - 285) / 55) ** 2)) + 0.05 * Math.exp(-(((((hue + 180) % 360) - 180) / 45) ** 2));
  return {
    base: toHex(oklchToLinear(lv.l, c, lv.h)),
    odd: toHex(oklchToLinear(lv.l + lv.delta, c, lv.h)),
    ground: toHex(oklchToLinear(0.43, 0.13 + more, hue)),
    deep: toHex(oklchToLinear(0.33, 0.1 + more, hue)),
  };
}

export interface Find extends RoundOutcome {
  level: number;
}

/** 10 points per level found (finding level 20 is worth 200). */
export function scoreFind(level: number): Find {
  return { level, points: 10 * level, quality: Math.min(1, level / 30) };
}
