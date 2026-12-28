import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { THEMES, type Theme } from "./themes";

/**
 * Seek: six themed words hidden in a grid of letters. Drag across a word to circle it.
 * Words run right, down, or diagonally; later puzzles also hide some backwards.
 */

export const SIZE = 9;
export const WORDS = 6;
export const TIME_MS = 120_000;

export type Dir = [number, number];
const FORWARD: Dir[] = [[1, 0], [0, 1], [1, 1], [1, -1]];

export interface Placement {
  word: string;
  /** cell indices, first letter first */
  cells: number[];
}
export interface Puzzle {
  theme: Theme;
  grid: string[];
  placements: Placement[];
}

const FILL = "EEEEEAAAAIIIOOONNNRRRTTTLLSSUDDGBCCMMPPFHVWYK";

/** In how many places a word can be read, whichever way round. */
export function places(grid: readonly string[], word: string): number {
  const back = [...word].reverse().join("");
  let n = 0;
  for (let c = 0; c < grid.length; c++)
    for (const [dx, dy] of FORWARD) {
      const x = (c % SIZE) + dx * (word.length - 1);
      const y = Math.floor(c / SIZE) + dy * (word.length - 1);
      if (x >= SIZE || y < 0 || y >= SIZE) continue;
      const text = Array.from(word, (_, i) => grid[c + (dy * SIZE + dx) * i]).join("");
      if (text === word || text === back) n++;
    }
  return n;
}

export function createPuzzle(seed: string): Puzzle {
  const rng = createRng(`seek:${seed}`);
  for (let attempt = 0; ; attempt++) {
    const theme = rng.pick(THEMES);
    const words = rng.shuffle(theme.words.filter((w) => w.length <= SIZE)).slice(0, WORDS).sort((a, b) => b.length - a.length);
    const grid: (string | null)[] = Array(SIZE * SIZE).fill(null);
    const placements: Placement[] = [];
    let ok = true;
    for (const [wi, word] of words.entries()) {
      // Two of the six read backwards, which makes them hide better.
      const backwards = wi >= WORDS - 2;
      const text = backwards ? [...word].reverse().join("") : word;
      let placed = false;
      for (let k = 0; k < 200 && !placed; k++) {
        const [dx, dy] = rng.pick(FORWARD);
        const x0 = rng.int(0, SIZE - 1);
        const y0 = rng.int(0, SIZE - 1);
        const cells: number[] = [];
        for (let i = 0; i < text.length; i++) {
          const x = x0 + dx * i;
          const y = y0 + dy * i;
          if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) break;
          const c = grid[y * SIZE + x];
          if (c !== null && c !== text[i]) break;
          cells.push(y * SIZE + x);
        }
        if (cells.length !== text.length) continue;
        cells.forEach((c, i) => (grid[c] = text[i]!));
        placements.push({ word, cells: backwards ? [...cells].reverse() : cells });
        placed = true;
      }
      if (!placed) ok = false;
    }
    if (!ok && attempt < 50) continue;
    // The letters around the words can happen to spell one of them once more, and found there it
    // wouldn't count. So they are dealt again until every word stands in one place only.
    for (let deal = 0; deal < 20; deal++) {
      const letters = grid.map((c) => c ?? FILL[rng.int(0, FILL.length - 1)]!);
      if (attempt >= 50 || words.every((w) => places(letters, w) === 1)) return { theme, grid: letters, placements };
    }
  }
}

/** Cells on the straight line from a to b (8 directions), or null if not a straight line. */
export function lineCells(a: number, b: number): number[] | null {
  const ax = a % SIZE;
  const ay = Math.floor(a / SIZE);
  const bx = b % SIZE;
  const by = Math.floor(b / SIZE);
  const dx = bx - ax;
  const dy = by - ay;
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) return null;
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  return Array.from({ length: n + 1 }, (_, i) => (ay + sy * i) * SIZE + (ax + sx * i));
}

/** Which unfound placement this selection matches, either way round. */
export function match(p: Puzzle, cells: readonly number[], found: ReadonlySet<string>): Placement | null {
  for (const pl of p.placements) {
    if (found.has(pl.word) || pl.cells.length !== cells.length) continue;
    const fwd = pl.cells.every((c, i) => c === cells[i]);
    const rev = pl.cells.every((c, i) => c === cells[cells.length - 1 - i]);
    if (fwd || rev) return pl;
  }
  return null;
}

/** 15 points per letter; finding all six adds 2 points per second left. */
export function wordPoints(word: string): RoundOutcome {
  return { points: word.length * 15, quality: Math.min(1, word.length / 7) };
}
export const timeBonus = (msLeft: number) => Math.round((msLeft / 1000) * 2);
