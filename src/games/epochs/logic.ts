import { speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { type Field, PEOPLE, type Person } from "./data";

/**
 * Epochs: a 3 × 3 grid, three fields down the side and three birth centuries across the top.
 * Nine famous names, each fits exactly one square. Knowledge first, then elimination does the rest.
 */

export const BOARDS = 3;
export const SIZE = 3;
export const CENTURIES = [1400, 1500, 1600, 1700, 1800, 1900] as const;
export const FIRST_TRY = 40;
export const SECOND_TRY = 20;
export const LATER_TRY = 5;
export const BOARD_MS = 100_000;
const SPEED: SpeedCurve = { max: 60, windowMs: BOARD_MS, fastestMs: 20_000, power: 1.3 };

export interface Tile {
  name: string;
  born: number;
  row: number;
  col: number;
}

export interface Board {
  index: number;
  fields: Field[];
  centuries: number[];
  /** Tray order: shuffled. */
  tiles: Tile[];
}

export const centuryOf = (year: number) => Math.floor(year / 100) * 100;
export const centuryLabel = (c: number) => `${c}s`;

/** Who may sit in (field, century) on a board with these fields. */
function candidates(field: Field, century: number, fields: readonly Field[], used: Set<string>): Person[] {
  return PEOPLE.filter((p) => p.field === field && centuryOf(p.born) === century && !used.has(p.name) && !(p.also ?? []).some((f) => fields.includes(f)));
}

/** Centuries for a board: the first boards spread out, the last ones side by side. */
function pickCenturies(rng: ReturnType<typeof createRng>, index: number): number[] {
  const spread = index === 0 ? 2 : index === 1 ? rng.int(1, 2) : 1;
  const start = rng.int(0, CENTURIES.length - 1 - spread * 2);
  return [0, 1, 2].map((k) => CENTURIES[start + k * spread]!);
}

export function createBoards(seed: string): Board[] {
  const rng = createRng(`epochs:${seed}`);
  const allFields = [...new Set(PEOPLE.map((p) => p.field))];
  const used = new Set<string>();
  const boards: Board[] = [];
  for (let index = 0; index < BOARDS; index++) {
    for (let attempt = 0; ; attempt++) {
      const fields = rng.shuffle(allFields).slice(0, SIZE);
      const centuries = pickCenturies(rng, attempt > 60 ? 0 : index);
      const taken = new Set(used);
      const tiles: Tile[] = [];
      let ok = true;
      for (let row = 0; row < SIZE && ok; row++) {
        for (let col = 0; col < SIZE; col++) {
          const pool = candidates(fields[row]!, centuries[col]!, fields, taken);
          if (!pool.length) {
            ok = false;
            break;
          }
          const p = rng.pick(pool);
          taken.add(p.name);
          tiles.push({ name: p.name, born: p.born, row, col });
        }
      }
      if (!ok && attempt < 400) continue;
      if (!ok) throw new Error("epochs: no board");
      for (const t of tiles) used.add(t.name);
      boards.push({ index, fields, centuries, tiles: rng.shuffle(tiles) });
      break;
    }
  }
  return boards;
}

/** Points for one tile, by how many tries it took (1 = first try). */
export function tilePoints(tries: number): number {
  return tries <= 1 ? FIRST_TRY : tries === 2 ? SECOND_TRY : LATER_TRY;
}

export interface BoardResult extends RoundOutcome {
  misses: number;
  placed: number;
  speed: number;
}

/** A finished board: tries per tile, and how long it took. */
export function scoreBoard(tries: readonly number[], ms: number): BoardResult {
  const placed = tries.reduce((t, n) => t + tilePoints(n), 0);
  const misses = tries.reduce((t, n) => t + Math.max(0, n - 1), 0);
  const speed = Math.round(speedBonus(ms, SPEED) * Math.max(0, 1 - misses / 6));
  const points = placed + speed;
  return { placed, misses, speed, points, quality: Math.max(0, Math.min(1, (placed - SIZE * SIZE * LATER_TRY) / (SIZE * SIZE * (FIRST_TRY - LATER_TRY)))) };
}
