import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import { createRng } from "@/platform/rng";

/**
 * Pour: hold to pour, let go to stop. Fill each glass to the line, or to a fraction of its
 * volume. Glasses that aren't straight make the level speed up or slow down as it rises, and the
 * stream already in the air still lands after you let go. One pour per glass, no topping up.
 */

export const ROUNDS = 8;
/** How long the stream takes to fall from the bottle to the glass, ms. */
export const FALL_MS = 160;

export type GlassKind = "tumbler" | "cone" | "flask" | "goblet" | "vase" | "flute";

export const GLASS_NAME: Record<GlassKind, string> = {
  tumbler: "tumbler",
  cone: "cocktail glass",
  flask: "flask",
  goblet: "goblet",
  vase: "vase",
  flute: "flute",
};

/** Half-width of the inside of the glass at height y (0 = bottom, 1 = rim), as a share of the widest glass. */
export function radiusAt(kind: GlassKind, y: number): number {
  const u = Math.max(0, Math.min(1, y));
  switch (kind) {
    case "tumbler":
      return 0.56 + 0.12 * u;
    case "cone":
      return 0.07 + 0.93 * u;
    case "flask":
      return u < 0.62 ? 0.92 - 0.95 * u : u < 0.7 ? 0.33 - (u - 0.62) * 1.2 : 0.234;
    case "goblet": {
      // A round bowl, widest a little under half way, a bit narrower at the rim.
      const d = u < 0.45 ? (u - 0.45) / 0.5 : (u - 0.45) / 0.75;
      return 0.05 + 0.8 * Math.sqrt(Math.max(0, 1 - d * d));
    }
    case "vase":
      return 0.5 + 0.28 * Math.cos(u * Math.PI * 1.6 + 0.2);
    case "flute":
      return 0.18 + 0.24 * Math.sin(u * Math.PI * 0.9) + 0.06 * u;
  }
}

const STEPS = 240;

/** Cumulative volume table, VOL[k] = volume below height k / STEPS (π dropped). */
export function volumeTable(kind: GlassKind): number[] {
  const out = [0];
  for (let k = 1; k <= STEPS; k++) {
    const r0 = radiusAt(kind, (k - 1) / STEPS);
    const r1 = radiusAt(kind, k / STEPS);
    out.push(out[k - 1]! + ((r0 * r0 + r1 * r1) / 2) * (1 / STEPS));
  }
  return out;
}

/** Height (0..1) at which the glass holds `v` (same units as the table). Above the rim returns > 1. */
export function levelOf(table: readonly number[], v: number): number {
  const total = table[STEPS]!;
  if (v <= 0) return 0;
  if (v >= total) return 1 + (v - total) / Math.max(1e-6, total);
  let lo = 0;
  let hi = STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (table[mid]! < v) lo = mid;
    else hi = mid;
  }
  const a = table[lo]!;
  const b = table[hi]!;
  return (lo + (b > a ? (v - a) / (b - a) : 0)) / STEPS;
}

export function volumeAt(table: readonly number[], level: number): number {
  const x = Math.max(0, Math.min(1, level)) * STEPS;
  const k = Math.min(STEPS - 1, Math.floor(x));
  return table[k]! + (table[k + 1]! - table[k]!) * (x - k);
}

export type Target = { kind: "line"; level: number; hides: boolean } | { kind: "volume"; frac: number; label: string };

export interface Round {
  index: number;
  glass: GlassKind;
  target: Target;
  /** ms to fill the whole glass at the pour rate */
  fillMs: number;
  /** the level (0..1) that would be perfect */
  goal: number;
  /** ms of holding that would land exactly on target */
  holdMs: number;
  drink: number;
}

/** Bright enough to stand out in the blue room, and with a foam of their own. */
export const DRINKS = [
  { top: "#ffc62e", bottom: "#ea5a06", foam: "#fff1bd" },
  { top: "#ff6a94", bottom: "#b80a48", foam: "#ffdbe6" },
  { top: "#a2ea48", bottom: "#23902c", foam: "#efffc9" },
  { top: "#45e2d2", bottom: "#047f92", foam: "#d6fffa" },
  { top: "#ff9a5c", bottom: "#c42a30", foam: "#ffe3cd" },
] as const;

const FRACTIONS: readonly [number, string][] = [
  [1 / 2, "half"],
  [1 / 3, "a third"],
  [2 / 3, "two thirds"],
  [1 / 4, "a quarter"],
  [3 / 4, "three quarters"],
];

export function createRounds(seed: string): Round[] {
  const rng = createRng(`pour:${seed}`);
  const shaped = rng.shuffle<GlassKind>(["cone", "flask", "goblet", "vase", "flute"]);
  // Two warm-ups with the line in view, three where it hides once you start, three by volume.
  const glasses: GlassKind[] = ["tumbler", shaped[0]!, shaped[1]!, shaped[2]!, shaped[3]!, rng.pick<GlassKind>(["tumbler", "flute"]), "cone", shaped[4] === "cone" ? "goblet" : shaped[4]!];
  const fills = [3200, 3000, 2900, 2700, 2500, 2800, 2600, 2500];
  const fracs = rng.shuffle(FRACTIONS.slice(1));
  const firstDrink = rng.int(0, DRINKS.length - 1);
  const used = new Set<number>();
  return glasses.map((glass, index) => {
    const table = volumeTable(glass);
    const total = table[table.length - 1]!;
    let target: Target;
    if (index < 5) {
      // A level whose volume needs a real pour: not a quick dribble at the bottom of a cone.
      let level = 0.6;
      for (let k = 0; k < 20; k++) {
        const l = Math.round(rng.range(index < 2 ? 0.45 : 0.3, 0.88) * 100) / 100;
        const share = volumeAt(table, l) / total;
        if (share > 0.18 && share < 0.92) {
          level = l;
          break;
        }
      }
      target = { kind: "line", level, hides: index >= 2 };
    } else {
      // The cone always asks for half: by volume that is far above half way up.
      let pick = FRACTIONS[0]!;
      if (glass !== "cone") {
        // A fraction not used yet whose level lands well inside the glass.
        const ok = fracs.find(([f]) => !used.has(f) && levelOf(table, f * total) > 0.22 && levelOf(table, f * total) < 0.9);
        if (ok) pick = ok;
      }
      used.add(pick[0]);
      target = { kind: "volume", frac: pick[0], label: pick[1] };
    }
    const goal = target.kind === "line" ? target.level : levelOf(table, target.frac * total);
    const goalVol = target.kind === "line" ? volumeAt(table, target.level) : target.frac * total;
    const fillMs = fills[index]!;
    return { index, glass, target, fillMs, goal, holdMs: Math.round((goalVol / total) * fillMs), drink: (firstDrink + index) % DRINKS.length };
  });
}

const LINE: AccuracyCurve = { perfect: 1.2, zero: 14 };
const VOLUME: AccuracyCurve = { perfect: 2, zero: 20 };

export interface Pour extends Judged {
  /** final level 0..1 (over 1 = spilled) */
  level: number;
  /** share of the glass's volume poured, 0..1+ */
  share: number;
  spilled: boolean;
  /** signed error in the round's unit (% of height or % of volume) */
  signed: number;
}

/** Score a pour by how much was held (ms). */
export function scorePour(r: Round, heldMs: number, streak: number): Pour {
  const table = volumeTable(r.glass);
  const total = table[table.length - 1]!;
  const share = Math.max(0, heldMs) / r.fillMs;
  const level = levelOf(table, share * total);
  const spilled = share > 1;
  const signed = r.target.kind === "line" ? (level - r.target.level) * 100 : (share - r.target.frac) * 100;
  const j = judge(spilled ? Infinity : signed, r.target.kind === "line" ? LINE : VOLUME, { streak });
  return { ...j, level, share, spilled, signed: Math.round(signed * 10) / 10 };
}
