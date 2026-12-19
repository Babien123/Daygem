import { createRng, type Rng } from "@/platform/rng";
import { type DuelOutcome, duelOutcome } from "@/games/kit/duel";

/*
 * Salvo: find and sink the computer's fleet before it sinks yours.
 * 8x8 waters, five ships (4, 3, 3, 2, 2). One shot each per turn, you first.
 * Both fleets are the same for everyone today, and the computer hunts with a
 * fixed method, so the race is identical for every player: only your shots differ.
 */

export const N = 8;
export const SIZES = [4, 3, 3, 2, 2] as const;
export const NAMES = ["Carrier", "Cruiser", "Frigate", "Cutter", "Skiff"] as const;
export const FLEET_CELLS = SIZES.reduce((a, b) => a + b, 0);

export interface Ship {
  cells: number[];
  size: number;
  name: string;
  vertical: boolean;
}
export const xy = (i: number) => [i % N, Math.floor(i / N)] as const;

function placeFleet(rng: Rng): Ship[] {
  for (;;) {
    const taken = new Set<number>();
    const ships: Ship[] = [];
    let ok = true;
    SIZES.forEach((size, k) => {
      if (!ok) return;
      for (let t = 0; t < 200; t++) {
        const vertical = rng.next() < 0.5;
        const x = rng.int(0, vertical ? N - 1 : N - size);
        const y = rng.int(0, vertical ? N - size : N - 1);
        const cells = Array.from({ length: size }, (_, j) => (vertical ? (y + j) * N + x : y * N + x + j));
        // No overlaps and no touching (not even corners): fairer and easier to read.
        const clash = cells.some((c) => {
          const [cx, cy] = xy(c);
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const nx = cx + dx;
              const ny = cy + dy;
              if (nx >= 0 && ny >= 0 && nx < N && ny < N && taken.has(ny * N + nx)) return true;
            }
          return false;
        });
        if (clash) continue;
        cells.forEach((c) => taken.add(c));
        ships.push({ cells, size, name: NAMES[k]!, vertical });
        return;
      }
      ok = false;
    });
    if (ok) return ships;
  }
}

export interface Setup {
  aiFleet: Ship[];
  yourFleet: Ship[];
  /** Every shot the computer will fire at your fleet, in order, until it is sunk. */
  aiPlan: number[];
}

export function createSetup(seed: string): Setup {
  const rng = createRng(`salvo:${seed}`);
  const aiFleet = placeFleet(rng);
  const yourFleet = placeFleet(rng);
  return { aiFleet, yourFleet, aiPlan: planShots(yourFleet, createRng(`salvo-ai:${seed}`)) };
}

export const shipAt = (fleet: Ship[], i: number) => fleet.find((s) => s.cells.includes(i));
export const isSunk = (ship: Ship, shots: ReadonlySet<number>) => ship.cells.every((c) => shots.has(c));
export const allSunk = (fleet: Ship[], shots: ReadonlySet<number>) => fleet.every((s) => isSunk(s, shots));

/** Cells around a sunk ship can't hold another ship (ships never touch). */
export function haloOf(ship: Ship): number[] {
  const out = new Set<number>();
  for (const c of ship.cells) {
    const [x, y] = xy(c);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && !ship.cells.includes(ny * N + nx)) out.add(ny * N + nx);
      }
  }
  return [...out];
}

/**
 * The computer's hunter: fire at random until it hits, then work along
 * the ship.
 */
function planShots(fleet: Ship[], rng: Rng): number[] {
  const shots = new Set<number>();
  const plan: number[] = [];
  // It hunts at random (no checkerboard trick), so a methodical player can beat it.
  const hunt = rng.shuffle(Array.from({ length: N * N }, (_, i) => i));
  const rest: number[] = [];
  let hits: number[] = [];
  const fire = (i: number) => {
    shots.add(i);
    plan.push(i);
    const s = shipAt(fleet, i);
    if (!s) return;
    hits.push(i);
    if (isSunk(s, shots)) {
      hits = hits.filter((h) => !s.cells.includes(h));
    }
  };
  // It does not rule out the water around sunk ships: a player who reads that gains on it.
  const free = (i: number) => !shots.has(i);
  let guard = 0;
  while (!allSunk(fleet, shots) && guard++ < 200) {
    if (hits.length) {
      // Target mode: extend a line through two hits, else try the four neighbours.
      const cands: number[] = [];
      const hs = [...hits].sort((a, b) => a - b);
      if (hs.length >= 2) {
        const [x0, y0] = xy(hs[0]!);
        const [x1, y1] = xy(hs[1]!);
        if (y0 === y1) {
          const row = hs.filter((h) => xy(h)[1] === y0).map((h) => xy(h)[0]);
          const lo = Math.min(...row) - 1;
          const hi = Math.max(...row) + 1;
          if (lo >= 0) cands.push(y0 * N + lo);
          if (hi < N) cands.push(y0 * N + hi);
        } else if (x0 === x1) {
          const col = hs.filter((h) => xy(h)[0] === x0).map((h) => xy(h)[1]);
          const lo = Math.min(...col) - 1;
          const hi = Math.max(...col) + 1;
          if (lo >= 0) cands.push(lo * N + x0);
          if (hi < N) cands.push(hi * N + x0);
        }
      }
      for (const h of hs) {
        const [x, y] = xy(h);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < N && ny < N) cands.push(ny * N + nx);
        }
      }
      const next = cands.find(free);
      if (next !== undefined) {
        fire(next);
        continue;
      }
      hits = [];
    }
    const next = hunt.find(free) ?? rest.find(free);
    if (next === undefined) break;
    fire(next);
  }
  return plan;
}

/** You shoot first, so a tie in shots goes to you. */
export function scoreGame(yourShots: number, yourHits: number, aiPlanLength: number, youDone: boolean): DuelOutcome {
  if (youDone && yourShots <= aiPlanLength) return duelOutcome("win", 60 + 25 * (aiPlanLength - yourShots), 0);
  return duelOutcome("loss", 0, yourHits * 25);
}
