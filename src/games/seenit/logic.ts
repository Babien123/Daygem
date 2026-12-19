import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { GLYPH_COLOURS, GLYPH_SHAPES, type GlyphColour, type GlyphShape } from "@/games/kit/memory-glyphs";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Seen It: continuous recognition. A stream of symbols (shape + colour); each one is either new
 * or an exact repeat of an earlier card. Repeats reach further back as the game goes on, and new
 * cards increasingly share a shape or colour with something recent (lookalikes).
 */

export const CARDS = 40;
export const LIVES = 3;

export interface Card {
  shape: GlyphShape;
  colour: GlyphColour;
  /** Cards since it was last shown, if it is a repeat; 0 for new cards. */
  lag: number;
  seen: boolean;
  /** A new card that shares shape or colour with a recent one. */
  lure: boolean;
  /** Time on screen to answer. */
  ms: number;
}

const key = (c: { shape: string; colour: string }) => `${c.shape}|${c.colour}`;

/** Lag range for a repeat at position i: short at first, much longer later. */
export function lagRange(i: number): [number, number] {
  if (i < 8) return [1, 3];
  if (i < 18) return [2, 6];
  if (i < 28) return [3, 10];
  return [4, 16];
}

export const timeFor = (i: number) => Math.round(Math.max(1500, 3200 - i * 45));

export function createStream(seed: string): Card[] {
  const rng = createRng(`seenit:${seed}`);
  const all = GLYPH_SHAPES.flatMap((shape) => GLYPH_COLOURS.map((c) => ({ shape, colour: c.id })));
  const used = new Set<string>();
  const out: Card[] = [];
  const timesShown = new Map<string, number>();
  for (let i = 0; i < CARDS; i++) {
    let card: Card | null = null;
    const wantRepeat = i >= 2 && rng.next() < 0.48;
    if (wantRepeat) {
      const [lo, hi] = lagRange(i);
      // Candidates: the last time each symbol appeared was exactly `lag` cards ago.
      const options: { lag: number; c: Card }[] = [];
      for (let lag = lo; lag <= hi && lag <= i; lag++) {
        const c = out[i - lag]!;
        const k = key(c);
        const lastIdx = out.map(key).lastIndexOf(k);
        if (lastIdx === i - lag && (timesShown.get(k) ?? 0) < 2 && !(lag === 1 && i > 10)) options.push({ lag, c });
      }
      if (options.length) {
        const { lag, c } = rng.pick(options);
        card = { shape: c.shape, colour: c.colour, lag, seen: true, lure: false, ms: timeFor(i) };
      }
    }
    if (!card) {
      const recent = out.slice(-8);
      const fresh = all.filter((x) => !used.has(key(x)));
      let pool = fresh;
      let lure = false;
      if (i >= 6 && rng.next() < Math.min(0.85, 0.3 + i * 0.02) && recent.length) {
        const lures = fresh.filter((x) => recent.some((r) => r.shape === x.shape || r.colour === x.colour));
        if (lures.length) {
          pool = lures;
          lure = true;
        }
      }
      // Avoid the same shape or colour as the card right before, unless it's a lure.
      const prev = out[i - 1];
      if (!lure && prev) {
        const apart = pool.filter((x) => x.shape !== prev.shape && x.colour !== prev.colour);
        if (apart.length) pool = apart;
      }
      const pickd = rng.pick(pool);
      card = { shape: pickd.shape, colour: pickd.colour, lag: 0, seen: false, lure, ms: timeFor(i) };
    }
    used.add(key(card));
    timesShown.set(key(card), (timesShown.get(key(card)) ?? 0) + 1);
    out.push(card);
  }
  return out;
}

export interface Answer extends RoundOutcome {
  right: boolean;
  base: number;
  speed: number;
  /** Extra for catching a repeat from far back. */
  reach: number;
  multiplier: number;
  timedOut: boolean;
}

export function scoreAnswer(card: Card, saidSeen: boolean | null, ms: number, streak: number): Answer {
  const timedOut = saidSeen === null;
  const right = !timedOut && saidSeen === card.seen;
  if (!right) return { right, base: 0, speed: 0, reach: 0, multiplier: 1, points: 0, quality: 0, timedOut };
  const base = 100;
  const speed = speedBonus(ms, { max: 60, windowMs: card.ms, fastestMs: 300, power: 1.5 });
  const reach = card.seen && card.lag >= 5 ? Math.min(60, (card.lag - 4) * 6) : 0;
  const multiplier = comboMultiplier(streak);
  return { right, base, speed, reach, multiplier, points: Math.round((base + speed + reach) * multiplier), quality: 1, timedOut };
}
