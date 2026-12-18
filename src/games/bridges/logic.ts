import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Bridges (hashi): join the islands with straight horizontal or vertical bridges, one or two
 * between any pair, so that each island has as many bridges as its number. Bridges can't cross
 * and every island must end up connected. Each puzzle is built from a random connected bridge
 * network and kept only if `countSolutions` finds it has exactly one solution.
 */

export interface Island {
  r: number;
  c: number;
  need: number;
}

/** A possible bridge: two islands that see each other along a row or column. */
export interface Edge {
  a: number;
  b: number;
  horiz: boolean;
  /** Grid cells strictly between the two islands. */
  cells: number[];
}

export interface Puzzle {
  rows: number;
  cols: number;
  islands: Island[];
  edges: Edge[];
  /** Pairs of edges that would cross. */
  crossings: [number, number][];
  /** Bridges per edge in the one solution. */
  solution: number[];
}

/** [grid size, islands] per board, by difficulty. Normal is the daily. */
export const BOARDS_BY: Record<DifficultyId, [number, number][]> = {
  easy: [[5, 6], [6, 8], [7, 10]],
  normal: [[6, 8], [7, 11], [8, 14]],
  hard: [[7, 12], [8, 16], [9, 19]],
};

export function edgesOf(rows: number, cols: number, islands: readonly { r: number; c: number }[]): { edges: Edge[]; crossings: [number, number][] } {
  const at = new Map<number, number>();
  islands.forEach((p, i) => at.set(p.r * cols + p.c, i));
  const edges: Edge[] = [];
  islands.forEach((p, a) => {
    for (const [dr, dc] of [[0, 1], [1, 0]] as const) {
      const cells: number[] = [];
      for (let r = p.r + dr, c = p.c + dc; r < rows && c < cols; r += dr, c += dc) {
        const b = at.get(r * cols + c);
        if (b !== undefined) {
          edges.push({ a, b, horiz: dr === 0, cells });
          break;
        }
        cells.push(r * cols + c);
      }
    }
  });
  const crossings: [number, number][] = [];
  edges.forEach((e, i) => {
    if (!e.horiz) return;
    const set = new Set(e.cells);
    edges.forEach((f, j) => {
      if (!f.horiz && f.cells.some((x) => set.has(x))) crossings.push([i, j]);
    });
  });
  return { edges, crossings };
}

function connected(n: number, edges: readonly Edge[], on: (e: number) => boolean): boolean {
  if (n <= 1) return true;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x]!)));
  let groups = n;
  edges.forEach((e, i) => {
    if (!on(i)) return;
    const x = find(e.a);
    const y = find(e.b);
    if (x !== y) {
      parent[x] = y;
      groups--;
    }
  });
  return groups === 1;
}

/** Number of solutions, stopping at `limit`. Constraint propagation plus branching on the tightest edge. */
export function countSolutions(islands: readonly Island[], edges: readonly Edge[], crossings: readonly [number, number][], limit = 2): number {
  const n = islands.length;
  const m = edges.length;
  const inc: number[][] = islands.map(() => []);
  edges.forEach((e, i) => {
    inc[e.a]!.push(i);
    inc[e.b]!.push(i);
  });
  const cross: number[][] = edges.map(() => []);
  for (const [i, j] of crossings) {
    cross[i]!.push(j);
    cross[j]!.push(i);
  }
  const lo0 = new Int8Array(m);
  const hi0 = new Int8Array(m);
  edges.forEach((e, i) => {
    const na = islands[e.a]!.need;
    const nb = islands[e.b]!.need;
    let h = Math.min(2, na, nb);
    // Two 1s (or two 2s joined twice) would close themselves off from everything else.
    if (n > 2 && na === nb && na <= 2) h = Math.min(h, na - 1);
    hi0[i] = h;
  });

  const propagate = (lo: Int8Array, hi: Int8Array): boolean => {
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < n; i++) {
        let sLo = 0;
        let sHi = 0;
        for (const e of inc[i]!) {
          sLo += lo[e]!;
          sHi += hi[e]!;
        }
        const need = islands[i]!.need;
        if (sHi < need || sLo > need) return false;
        for (const e of inc[i]!) {
          const nl = Math.max(lo[e]!, need - (sHi - hi[e]!));
          const nh = Math.min(hi[e]!, need - (sLo - lo[e]!));
          if (nl > nh) return false;
          if (nl !== lo[e] || nh !== hi[e]) {
            sLo += nl - lo[e]!;
            sHi += nh - hi[e]!;
            lo[e] = nl;
            hi[e] = nh;
            changed = true;
          }
        }
      }
      for (let e = 0; e < m; e++)
        if (lo[e]! > 0)
          for (const x of cross[e]!) {
            if (lo[x]! > 0) return false;
            if (hi[x] !== 0) {
              hi[x] = 0;
              changed = true;
            }
          }
    }
    return connected(n, edges, (e) => hi[e]! > 0);
  };

  let count = 0;
  const go = (lo: Int8Array, hi: Int8Array) => {
    if (count >= limit || !propagate(lo, hi)) return;
    let pick = -1;
    let best = 99;
    for (let e = 0; e < m; e++) {
      if (lo[e] === hi[e]) continue;
      const span = hi[e]! - lo[e]!;
      if (span < best) {
        best = span;
        pick = e;
        if (span === 1) break;
      }
    }
    if (pick < 0) {
      if (connected(n, edges, (e) => lo[e]! > 0)) count++;
      return;
    }
    for (let v = hi[pick]!; v >= lo[pick]! && count < limit; v--) {
      const l2 = lo.slice();
      const h2 = hi.slice();
      l2[pick] = v;
      h2[pick] = v;
      go(l2, h2);
    }
  };
  go(lo0, hi0);
  return count;
}

function build(size: number, target: number, rng: Rng): { islands: Island[]; bridges: Map<string, number> } {
  const occ = new Int8Array(size * size); // 0 empty, 1 island, 2 bridge
  const pts: { r: number; c: number }[] = [];
  const bridges = new Map<string, number>();
  const id = new Map<number, number>();
  const add = (r: number, c: number) => {
    occ[r * size + c] = 1;
    id.set(r * size + c, pts.length);
    pts.push({ r, c });
  };
  const nearIsland = (r: number, c: number) =>
    [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => {
      const rr = r + dr!;
      const cc = c + dc!;
      return rr >= 0 && cc >= 0 && rr < size && cc < size && occ[rr * size + cc] === 1;
    });
  add(rng.int(0, size - 1), rng.int(0, size - 1));
  for (let tries = 0; pts.length < target && tries < 600; tries++) {
    const from = rng.int(0, pts.length - 1);
    const p = pts[from]!;
    const [dr, dc] = rng.pick([[-1, 0], [1, 0], [0, -1], [0, 1]] as const);
    const len = rng.int(2, Math.max(2, Math.ceil(size / 2)));
    const r = p.r + dr * len;
    const c = p.c + dc * len;
    if (r < 0 || c < 0 || r >= size || c >= size || occ[r * size + c] !== 0 || nearIsland(r, c)) continue;
    let free = true;
    for (let k = 1; k < len; k++) if (occ[(p.r + dr * k) * size + p.c + dc * k] !== 0) free = false;
    if (!free) continue;
    for (let k = 1; k < len; k++) occ[(p.r + dr * k) * size + p.c + dc * k] = 2;
    add(r, c);
    const key = [from, pts.length - 1].sort((x, y) => x - y).join("-");
    bridges.set(key, rng.next() < 0.4 ? 2 : 1);
  }
  // A few extra bridges between islands that already see each other close loops (and add variety).
  const { edges } = edgesOf(size, size, pts);
  for (const e of rng.shuffle(edges)) {
    const key = [e.a, e.b].sort((x, y) => x - y).join("-");
    if (bridges.has(key) || rng.next() < 0.6 || e.cells.some((x) => occ[x] !== 0)) continue;
    e.cells.forEach((x) => (occ[x] = 2));
    bridges.set(key, rng.next() < 0.35 ? 2 : 1);
  }
  const need = pts.map(() => 0);
  for (const [key, v] of bridges) {
    const [a, b] = key.split("-").map(Number);
    need[a!]! += v;
    need[b!]! += v;
  }
  return { islands: pts.map((p, i) => ({ ...p, need: need[i]! })), bridges };
}

function makePuzzle(size: number, target: number, rng: Rng): Puzzle {
  for (let tries = 0; tries < 300; tries++) {
    const built = build(size, target, rng);
    if (built.islands.length < target - 1) continue;
    // Trim empty border rows and columns.
    const r0 = Math.min(...built.islands.map((p) => p.r));
    const c0 = Math.min(...built.islands.map((p) => p.c));
    const islands = built.islands.map((p) => ({ ...p, r: p.r - r0, c: p.c - c0 }));
    const rows = Math.max(...islands.map((p) => p.r)) + 1;
    const cols = Math.max(...islands.map((p) => p.c)) + 1;
    if (rows < 3 || cols < 3) continue;
    const { edges, crossings } = edgesOf(rows, cols, islands);
    const solution = edges.map((e) => built.bridges.get([e.a, e.b].sort((x, y) => x - y).join("-")) ?? 0);
    if (countSolutions(islands, edges, crossings) === 1) return { rows, cols, islands, edges, crossings, solution };
  }
  // Not expected in practice: a tiny two-island board that is always unique.
  return { rows: 1, cols: 3, islands: [{ r: 0, c: 0, need: 2 }, { r: 0, c: 2, need: 2 }], edges: [{ a: 0, b: 1, horiz: true, cells: [1] }], crossings: [], solution: [2] };
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(`bridges:${difficulty}:${seed}`);
  return BOARDS_BY[difficulty].map(([size, n]) => makePuzzle(size, n, rng));
}

/** Par time: seven seconds per island. */
export const parMs = (p: Puzzle) => 10_000 + p.islands.length * 7000;

export function scoreBridges(p: Puzzle, solved: boolean, ms: number): PuzzleScore {
  return scorePuzzle({ solved, ms, parMs: parMs(p) });
}

/** Bridges currently on each island. */
export function degrees(p: Puzzle, counts: readonly number[]): number[] {
  const d = p.islands.map(() => 0);
  p.edges.forEach((e, i) => {
    d[e.a]! += counts[i]!;
    d[e.b]! += counts[i]!;
  });
  return d;
}

/** Edges that block edge `i` (crossing it) and currently have a bridge. */
export function blockers(p: Puzzle, counts: readonly number[], i: number): number[] {
  return p.crossings.flatMap(([x, y]) => (x === i && counts[y]! > 0 ? [y] : y === i && counts[x]! > 0 ? [x] : []));
}

export function isSolved(p: Puzzle, counts: readonly number[]): boolean {
  const d = degrees(p, counts);
  return d.every((v, i) => v === p.islands[i]!.need) && connected(p.islands.length, p.edges, (e) => counts[e]! > 0);
}

/** The edge between two islands, if they see each other. */
export function edgeBetween(p: Puzzle, a: number, b: number): number {
  return p.edges.findIndex((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
}
