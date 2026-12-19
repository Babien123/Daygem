import { comboMultiplier } from "@/games/kit/scoring";
import { GLYPH_COLOURS, GLYPH_SHAPES, type GlyphColour, type GlyphShape } from "@/games/kit/memory-glyphs";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Pairs: classic concentration with a peek. Each board shows every card briefly, turns them
 * face down, and you flip two at a time to match them, against a board clock.
 */

export interface Symbol {
  shape: GlyphShape;
  colour: GlyphColour;
}

export interface Board {
  index: number;
  cols: number;
  rows: number;
  /** Symbol index for every card, row by row. Each index appears exactly twice. */
  cards: number[];
  symbols: Symbol[];
  peekMs: number;
  timeMs: number;
  /** Lookalikes: shapes come in two colours. */
  twins: boolean;
}

export const PLAN = [
  { cols: 4, rows: 3, peekMs: 1700, timeMs: 40_000, twins: false },
  { cols: 4, rows: 4, peekMs: 2100, timeMs: 55_000, twins: false },
  { cols: 4, rows: 5, peekMs: 2500, timeMs: 75_000, twins: true },
] as const;

export function createBoards(seed: string): Board[] {
  const rng = createRng(`pairs:${seed}`);
  return PLAN.map((p, index) => {
    const pairs = (p.cols * p.rows) / 2;
    let symbols: Symbol[];
    if (p.twins) {
      // Five shapes, each in two different colours: you must remember colour as well as shape.
      const shapes = rng.shuffle(GLYPH_SHAPES).slice(0, pairs / 2);
      symbols = shapes.flatMap((shape) => {
        const [a, b] = rng.shuffle(GLYPH_COLOURS);
        return [
          { shape, colour: a!.id },
          { shape, colour: b!.id },
        ];
      });
    } else {
      const shapes = rng.shuffle(GLYPH_SHAPES).slice(0, pairs);
      // Spread the colours so neighbours in the palette don't all land on one board.
      const colours = rng.shuffle(GLYPH_COLOURS);
      symbols = shapes.map((shape, k) => ({ shape, colour: colours[k % colours.length]!.id }));
    }
    const cards = rng.shuffle(symbols.flatMap((_, k) => [k, k]));
    return { index, cols: p.cols, rows: p.rows, cards, symbols, peekMs: p.peekMs, timeMs: p.timeMs, twins: p.twins };
  });
}

export interface PairOutcome extends RoundOutcome {
  multiplier: number;
}

/** Points for a match. `streak` = pairs matched in a row before this one, without a slip. */
export function scorePair(streak: number, slipsSinceLast: number): PairOutcome {
  const multiplier = comboMultiplier(streak);
  return { multiplier, points: Math.round(100 * multiplier), quality: slipsSinceLast === 0 ? 1 : slipsSinceLast === 1 ? 0.6 : 0.3 };
}

/**
 * A mismatch is a slip (it breaks the combo) only if memory could have avoided it:
 * the second card had been seen before, or the first card's partner had been seen before.
 * Two never-seen cards that don't match are just exploring.
 */
export function isSlip(cards: readonly number[], seen: ReadonlySet<number>, first: number, second: number): boolean {
  if (seen.has(second)) return true;
  const partner = cards.findIndex((s, i) => s === cards[first] && i !== first);
  return partner >= 0 && seen.has(partner) && partner !== second;
}

/** Board bonus: 6 per second left, plus 20 per pair beyond your slips. Zero if the clock ran out. */
export function boardBonus(board: Board, msLeft: number, slips: number, cleared: boolean) {
  if (!cleared) return { time: 0, clean: 0, total: 0 };
  const pairs = board.cards.length / 2;
  const time = Math.max(0, Math.round(msLeft / 1000)) * 6;
  const clean = Math.max(0, pairs - slips) * 20;
  return { time, clean, total: time + clean };
}
