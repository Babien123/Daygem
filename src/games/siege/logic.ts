import { createRng, type Rng } from "@/platform/rng";

/*
 * Siege: a road winds through a valley. Before each of eight waves you make one
 * move: build a tower on an empty square or upgrade one you have. Then the wave
 * runs on its own. The road, the waves and the order they come in are the same
 * for everyone that day.
 */

export const COLS = 9;
export const ROWS = 7;
export const WAVES = 8;
export const LIVES = 10;
export const TICK_MS = 50;

export type TowerKind = "arrow" | "cannon" | "frost";
export const TOWERS: Record<TowerKind, { name: string; text: string; range: number; damage: number; cooldown: number; splash: number; slow: number }> = {
  arrow: { name: "Archer", text: "Quick single shots, long reach", range: 2.2, damage: 1, cooldown: 6, splash: 0, slow: 0 },
  cannon: { name: "Cannon", text: "Slow, heavy shots that hit a group", range: 1.6, damage: 3, cooldown: 20, splash: 0.9, slow: 0 },
  frost: { name: "Frost", text: "Slows everything near it, small sting", range: 1.6, damage: 0.4, cooldown: 10, splash: 0, slow: 0.5 },
};
export const MAX_LEVEL = 3;

export type FoeKind = "scout" | "grunt" | "brute";
export const FOES: Record<FoeKind, { hp: number; speed: number; name: string }> = {
  scout: { hp: 3, speed: 0.075, name: "Scout" },
  grunt: { hp: 6, speed: 0.05, name: "Grunt" },
  brute: { hp: 16, speed: 0.032, name: "Brute" },
};

export interface Tower {
  cell: number;
  kind: TowerKind;
  level: number;
}
export interface Map {
  /** Road squares in walking order, entering at the left edge and leaving at the right. */
  path: number[];
  waves: FoeKind[][];
}

export const cellXY = (c: number) => [c % COLS, Math.floor(c / COLS)] as const;

/** A road that snakes left to right with a few switchbacks. */
function makePath(rng: Rng): number[] {
  for (;;) {
    const path: number[] = [];
    let x = 0;
    let y = rng.int(1, ROWS - 2);
    path.push(y * COLS + x);
    const seen = new Set(path);
    let ok = true;
    while (x < COLS - 1) {
      // Run right 1-2 squares, then maybe swing up or down.
      const run = rng.int(1, 2);
      for (let i = 0; i < run && x < COLS - 1; i++) {
        x++;
        path.push(y * COLS + x);
      }
      if (x >= COLS - 1) break;
      const target = rng.pick([0, 1, ROWS - 2, ROWS - 1, rng.int(0, ROWS - 1)]);
      const dir = Math.sign(target - y);
      while (y !== target) {
        y += dir;
        const c = y * COLS + x;
        if (seen.has(c)) ok = false;
        path.push(c);
        seen.add(c);
      }
    }
    // Long, winding roads only: enough room for towers to see the road twice.
    if (ok && path.length >= 22 && path.length <= 30 && new Set(path).size === path.length) return path;
  }
}

export function createMap(seed: string): Map {
  const rng = createRng(`siege:${seed}`);
  const path = makePath(rng);
  const waves: FoeKind[][] = [];
  for (let w = 0; w < WAVES; w++) {
    const n = 5 + Math.round(w * 1.5);
    const brutes = w >= 3 ? Math.floor((w - 1) / 2) : 0;
    const scouts = w >= 1 ? rng.int(1, 1 + Math.floor(w / 2)) : 0;
    const list: FoeKind[] = [...Array(brutes).fill("brute"), ...Array(scouts).fill("scout"), ...Array(Math.max(0, n - brutes - scouts)).fill("grunt")];
    waves.push(rng.shuffle(list));
  }
  return { path, waves };
}

export const hpOf = (k: FoeKind, wave: number) => Math.round(FOES[k].hp * (1 + wave * 0.7));
export const towerStat = (t: Tower) => {
  const b = TOWERS[t.kind];
  return { ...b, damage: b.damage * (1 + 0.6 * (t.level - 1)), range: b.range + 0.35 * (t.level - 1), slow: b.slow ? Math.min(0.7, b.slow + 0.1 * (t.level - 1)) : 0 };
};

export interface Foe {
  id: number;
  kind: FoeKind;
  hp: number;
  maxHp: number;
  /** distance along the path in squares; < 0 still waiting to enter */
  d: number;
  dead: boolean;
  leaked: boolean;
}
export interface Shot {
  from: number;
  to: [number, number];
  kind: TowerKind;
  tick: number;
}
export interface Frame {
  foes: Foe[];
  shots: Shot[];
  tick: number;
}

/** Position on the road at distance d (squares), in square units (centre of square = +0.5). */
export function pointAt(path: number[], d: number): [number, number] {
  const i = Math.max(0, Math.min(path.length - 1, Math.floor(d)));
  const j = Math.min(path.length - 1, i + 1);
  const f = Math.max(0, Math.min(1, d - i));
  const [ax, ay] = cellXY(path[i]!);
  const [bx, by] = cellXY(path[j]!);
  return [ax + 0.5 + (bx - ax) * f, ay + 0.5 + (by - ay) * f];
}

export class WaveSim {
  foes: Foe[];
  shots: Shot[] = [];
  tick = 0;
  cool: number[];
  constructor(
    public map: Map,
    public towers: Tower[],
    public wave: number,
  ) {
    this.foes = map.waves[wave]!.map((k, i) => ({ id: i, kind: k, hp: hpOf(k, wave), maxHp: hpOf(k, wave), d: -i * 1.1, dead: false, leaked: false }));
    this.cool = towers.map(() => 0);
  }
  get done() {
    return this.foes.every((f) => f.dead || f.leaked);
  }
  step() {
    this.tick++;
    const end = this.map.path.length - 0.5;
    for (const f of this.foes) {
      if (f.dead || f.leaked) continue;
      let speed = FOES[f.kind].speed;
      if (f.d >= 0) {
        const [x, y] = pointAt(this.map.path, f.d);
        for (const t of this.towers) {
          const st = towerStat(t);
          if (!st.slow) continue;
          const [tx, ty] = cellXY(t.cell);
          if (Math.hypot(tx + 0.5 - x, ty + 0.5 - y) <= st.range) speed = Math.min(speed, FOES[f.kind].speed * (1 - st.slow));
        }
      }
      f.d += speed;
      if (f.d >= end) f.leaked = true;
    }
    this.towers.forEach((t, k) => {
      if (this.cool[k]! > 0) return void this.cool[k]!--;
      const st = towerStat(t);
      const [tx, ty] = cellXY(t.cell);
      const inRange = this.foes.filter((f) => !f.dead && !f.leaked && f.d >= 0 && Math.hypot(...sub(pointAt(this.map.path, f.d), [tx + 0.5, ty + 0.5])) <= st.range);
      if (!inRange.length) return;
      const target = inRange.reduce((a, b) => (b.d > a.d ? b : a));
      const at = pointAt(this.map.path, target.d);
      if (st.slow) {
        // Frost pulses: a small hit to everything in range.
        for (const f of inRange) this.hit(f, st.damage);
      } else {
        this.hit(target, st.damage);
        if (st.splash) for (const f of inRange) if (f !== target && Math.hypot(...sub(pointAt(this.map.path, f.d), at)) <= st.splash) this.hit(f, st.damage / 2);
      }
      this.shots.push({ from: t.cell, to: at, kind: t.kind, tick: this.tick });
      this.cool[k] = st.cooldown;
    });
    this.shots = this.shots.filter((s) => this.tick - s.tick < 4);
  }
  private hit(f: Foe, dmg: number) {
    f.hp -= dmg;
    if (f.hp <= 0.0001) f.dead = true;
  }
  run(): { killed: number; leaked: number } {
    let guard = 0;
    while (!this.done && guard++ < 20_000) this.step();
    return this.result();
  }
  result() {
    return { killed: this.foes.filter((f) => f.dead).length, leaked: this.foes.filter((f) => f.leaked).length };
  }
}
const sub = (a: [number, number], b: [number, number]): [number, number] => [a[0] - b[0], a[1] - b[1]];

export type Move = { type: "build"; cell: number; kind: TowerKind } | { type: "upgrade"; cell: number };

export function canMove(map: Map, towers: Tower[], m: Move): boolean {
  if (m.type === "build") return !map.path.includes(m.cell) && !towers.some((t) => t.cell === m.cell) && m.cell >= 0 && m.cell < COLS * ROWS;
  const t = towers.find((x) => x.cell === m.cell);
  return !!t && t.level < MAX_LEVEL;
}

export function applyMove(towers: Tower[], m: Move): Tower[] {
  if (m.type === "build") return [...towers, { cell: m.cell, kind: m.kind, level: 1 }];
  return towers.map((t) => (t.cell === m.cell ? { ...t, level: t.level + 1 } : t));
}

/** 10 per foe stopped, 60 per life left at the end, 300 if nothing got through. */
export function scoreSiege(killed: number, lives: number) {
  const clean = lives === LIVES;
  return { points: killed * 10 + Math.max(0, lives) * 60 + (clean ? 300 : 0), clean };
}

/** Squares next to the road (where towers do the most), most road in reach first. */
export function roadReach(map: Map, cell: number, range: number): number {
  const [x, y] = cellXY(cell);
  return map.path.filter((c) => {
    const [px, py] = cellXY(c);
    return Math.hypot(px - x, py - y) <= range;
  }).length;
}
