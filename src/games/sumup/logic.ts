import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Sum Up: tap numbers on the board that add up to exactly the target.
 * Used tiles drop away and new ones fall in. 60 seconds; using more tiles scores more.
 */

export const SIZE = 4;
export const TIME_MS = 60_000;

export interface Tile {
  id: number;
  value: number;
}

export class SumGame {
  private rng: Rng;
  private nextId = 0;
  board: Tile[];
  target = 0;
  /** how many tiles the generated solution uses (2..4) */
  parts = 2;
  cleared = 0;

  constructor(seed: string) {
    this.rng = createRng(`sumup:${seed}`);
    this.board = Array.from({ length: SIZE * SIZE }, () => this.newTile());
    this.newTarget();
  }

  private newTile(): Tile {
    return { id: this.nextId++, value: this.rng.int(1, 9) };
  }

  /** Target = sum of 2-4 random tiles on the board, so there is always a solution. More parts later on. */
  newTarget() {
    const maxParts = this.cleared < 3 ? 2 : this.cleared < 8 ? 3 : 4;
    this.parts = this.rng.int(2, maxParts);
    const pick = this.rng.shuffle(this.board).slice(0, this.parts);
    this.target = pick.reduce((t, x) => t + x.value, 0);
  }

  /** Remove the used tiles (by id), refill in place, set a new target. */
  clear(ids: readonly number[]) {
    this.board = this.board.map((t) => (ids.includes(t.id) ? this.newTile() : t));
    this.cleared++;
    this.newTarget();
  }
}

export interface Clear extends RoundOutcome {
  tiles: number;
}

/** 25 per tile used. A 4-tile sum is worth twice a 2-tile one. */
export function scoreClear(tiles: number): Clear {
  return { tiles, points: 25 * tiles, quality: Math.min(1, tiles / 4) };
}
