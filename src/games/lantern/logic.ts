import { createRng } from "@/platform/rng";

/*
 * Lantern: you carry a lantern down through dark maze floors. You only see what
 * its light reaches, and the flame leans toward the stairs down. Oil burns all the
 * time; flasks hidden in dead ends top it up. Find the stairs, grab gems on the
 * way, and go as deep as you can before the light goes out.
 * Floors follow the day's seed.
 */

export const COLS = 11;
export const ROWS = 15;
export const MAX_OIL = 30;
export const FLASK = 10;
export const STAIRS_OIL = 5;
export const SPEED = 6;

/** Opening bits per cell. */
export const N = 1;
export const E = 2;
export const S = 4;
export const Wd = 8;
export const DIRS = [
  { bit: N, dx: 0, dy: -1, back: S },
  { bit: E, dx: 1, dy: 0, back: Wd },
  { bit: S, dx: 0, dy: 1, back: N },
  { bit: Wd, dx: -1, dy: 0, back: E },
] as const;
export type Dir = 0 | 1 | 2 | 3;

export interface Floor {
  n: number;
  /** open[y * COLS + x]: bit mask of open sides. */
  open: number[];
  start: number;
  exit: number;
  flasks: number[];
  gems: number[];
}

const idx = (x: number, y: number) => y * COLS + x;

export function distances(open: number[], from: number): number[] {
  const d = Array<number>(COLS * ROWS).fill(-1);
  d[from] = 0;
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    const x = c % COLS;
    const y = Math.floor(c / COLS);
    for (const dir of DIRS) {
      if (!(open[c]! & dir.bit)) continue;
      const nb = idx(x + dir.dx, y + dir.dy);
      if (d[nb] !== -1) continue;
      d[nb] = d[c]! + 1;
      q.push(nb);
    }
  }
  return d;
}

/** Floor n of the day: a maze with a few loops, stairs far from the start, flasks in dead ends, gems scattered. */
export function createFloor(seed: string, n = 1): Floor {
  const r = createRng(`lantern:${seed}:${n}`);
  const open = Array<number>(COLS * ROWS).fill(0);
  const seen = Array<boolean>(COLS * ROWS).fill(false);
  const start = idx(r.int(0, COLS - 1), ROWS - 1);
  const stack = [start];
  seen[start] = true;
  while (stack.length) {
    const c = stack[stack.length - 1]!;
    const x = c % COLS;
    const y = Math.floor(c / COLS);
    const opts = DIRS.filter((d) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !seen[idx(nx, ny)];
    });
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const d = r.pick(opts);
    const nb = idx(x + d.dx, y + d.dy);
    open[c]! |= d.bit;
    open[nb]! |= d.back;
    seen[nb] = true;
    stack.push(nb);
  }
  // A few loops so there is more than one way down.
  const loops = Math.round(COLS * ROWS * 0.1);
  for (let k = 0; k < loops; k++) {
    const x = r.int(0, COLS - 2);
    const y = r.int(0, ROWS - 2);
    const d = DIRS[r.next() < 0.5 ? 1 : 2];
    open[idx(x, y)]! |= d.bit;
    open[idx(x + d.dx, y + d.dy)]! |= d.back;
  }
  const dist = distances(open, start);
  const max = Math.max(...dist);
  // Stairs: somewhere in the far part of the floor, not always the very farthest cell.
  const far = dist.map((d, i) => [d, i] as const).filter(([d]) => d >= max * 0.7).map(([, i]) => i);
  const exit = r.pick(far);
  const deadEnds = r.shuffle(open.map((o, i) => [o, i] as const).filter(([o, i]) => [N, E, S, Wd].includes(o) && i !== start && i !== exit).map(([, i]) => i));
  const flasks = deadEnds.filter((i) => dist[i]! > 6).slice(0, Math.max(2, 4 - Math.floor(n / 3)));
  const taken = new Set([start, exit, ...flasks]);
  const gems: number[] = [];
  for (const i of r.shuffle(Array.from({ length: COLS * ROWS }, (_, k) => k))) {
    if (gems.length >= 8) break;
    if (taken.has(i) || dist[i]! < 3) continue;
    gems.push(i);
    taken.add(i);
  }
  return { n, open, start, exit, flasks, gems };
}

export type LanternEvent =
  | { kind: "step" }
  | { kind: "gem"; cell: number; points: number }
  | { kind: "flask"; cell: number }
  | { kind: "stairs"; floor: number; points: number }
  | { kind: "floor"; floor: number }
  | { kind: "low" }
  | { kind: "out" };

export class LanternSim {
  seed: string;
  floor: Floor;
  /** Current cell and the one being walked to. */
  cell: number;
  to: number;
  /** 0..1 progress from cell to `to`. */
  k = 0;
  dir: Dir | null = null;
  held: Dir | null = null;
  queued: Dir | null = null;
  oil = MAX_OIL;
  t = 0;
  score = 0;
  gemsTaken = 0;
  floorsDone = 0;
  over = false;
  started = false;
  seen: Set<number> = new Set();
  got: Set<number> = new Set();
  /** Descending animation between floors. */
  descend = 0;
  warned = false;

  constructor(seed: string) {
    this.seed = seed;
    this.floor = createFloor(seed, 1);
    this.cell = this.to = this.floor.start;
    this.light();
  }

  /** Position in cell units (cell centres on whole numbers). */
  get pos() {
    const ax = this.cell % COLS;
    const ay = Math.floor(this.cell / COLS);
    const bx = this.to % COLS;
    const by = Math.floor(this.to / COLS);
    return { x: ax + (bx - ax) * this.k, y: ay + (by - ay) * this.k };
  }
  get drain() {
    return 1 + (this.floor.n - 1) * 0.07;
  }
  /** Light radius in cells. */
  get radius() {
    return 1.1 + 2.6 * Math.pow(Math.max(0, this.oil) / MAX_OIL, 0.7);
  }
  /** Direction from the lantern to the stairs (radians, y down). */
  get lean() {
    const p = this.pos;
    return Math.atan2(Math.floor(this.floor.exit / COLS) - p.y, (this.floor.exit % COLS) - p.x);
  }

  canGo(cell: number, d: Dir) {
    return (this.floor.open[cell]! & DIRS[d].bit) !== 0;
  }

  /** Swipe / tap: turn at the next chance. */
  queue(d: Dir) {
    if (this.over) return;
    this.started = true;
    this.queued = d;
    this.tryStart();
  }
  /** Key held down (or released with null). */
  hold(d: Dir | null) {
    if (this.over) return;
    this.held = d;
    if (d !== null) {
      this.started = true;
      this.queued = d;
      this.tryStart();
    }
  }

  private tryStart() {
    const want = this.queued;
    if (want === null || this.descend > 0) return;
    if (this.dir !== null && this.k > 0 && want === ((this.dir + 2) % 4) as Dir) {
      // Turn straight round mid-corridor.
      [this.cell, this.to] = [this.to, this.cell];
      this.k = 1 - this.k;
      this.dir = want;
      this.queued = null;
      return;
    }
    if (this.dir === null && this.canGo(this.cell, want)) {
      this.dir = want;
      this.to = this.cell + DIRS[want].dx + DIRS[want].dy * COLS;
      this.k = 0;
      this.queued = null;
    }
  }

  private light() {
    const p = this.pos;
    const rad = this.radius;
    const r2 = Math.ceil(rad);
    for (let y = Math.max(0, Math.floor(p.y) - r2); y <= Math.min(ROWS - 1, Math.ceil(p.y) + r2); y++) {
      for (let x = Math.max(0, Math.floor(p.x) - r2); x <= Math.min(COLS - 1, Math.ceil(p.x) + r2); x++) {
        if (Math.hypot(x - p.x, y - p.y) <= rad) this.seen.add(idx(x, y));
      }
    }
  }

  step(dt: number): LanternEvent[] {
    const ev: LanternEvent[] = [];
    if (this.over || !this.started) return ev;
    this.t += dt;
    if (this.descend > 0) {
      this.descend -= dt;
      if (this.descend <= 0) {
        this.floor = createFloor(this.seed, this.floor.n + 1);
        this.cell = this.to = this.floor.start;
        this.k = 0;
        this.dir = null;
        this.queued = this.held;
        this.seen = new Set();
        this.got = new Set();
        this.light();
        ev.push({ kind: "floor", floor: this.floor.n });
        this.tryStart();
      }
      return ev;
    }
    this.oil -= dt * this.drain;
    if (!this.warned && this.oil < MAX_OIL * 0.25) {
      this.warned = true;
      ev.push({ kind: "low" });
    } else if (this.oil > MAX_OIL * 0.35) this.warned = false;
    if (this.oil <= 0) {
      this.oil = 0;
      this.over = true;
      ev.push({ kind: "out" });
      return ev;
    }
    if (this.queued !== null) this.tryStart();
    let move = dt * SPEED;
    for (let guard = 0; guard < 4 && move > 0 && this.dir !== null; guard++) {
      const need = 1 - this.k;
      if (move < need) {
        this.k += move;
        move = 0;
        break;
      }
      move -= need;
      this.cell = this.to;
      this.k = 0;
      this.arrive(ev);
      if (this.over || this.descend > 0) return ev;
      this.choose();
    }
    if (this.dir === null) this.tryStart();
    this.light();
    return ev;
  }

  private arrive(ev: LanternEvent[]) {
    const f = this.floor;
    const c = this.cell;
    ev.push({ kind: "step" });
    if (f.gems.includes(c) && !this.got.has(c)) {
      this.got.add(c);
      const points = 10;
      this.score += points;
      this.gemsTaken++;
      ev.push({ kind: "gem", cell: c, points });
    }
    if (f.flasks.includes(c) && !this.got.has(c)) {
      this.got.add(c);
      this.oil = Math.min(MAX_OIL, this.oil + FLASK);
      this.score += 5;
      ev.push({ kind: "flask", cell: c });
    }
    if (c === f.exit) {
      const points = 80 + f.n * 20;
      this.score += points;
      this.floorsDone++;
      this.oil = Math.min(MAX_OIL, this.oil + STAIRS_OIL);
      this.descend = 0.9;
      this.dir = null;
      ev.push({ kind: "stairs", floor: f.n, points });
    }
  }

  /** At a cell: take the wanted turn, follow a bend, or stop at a junction / dead end. */
  private choose() {
    const c = this.cell;
    const back = this.dir === null ? -1 : (this.dir + 2) % 4;
    const want = this.queued ?? this.held;
    const exits = ([0, 1, 2, 3] as Dir[]).filter((d) => this.canGo(c, d) && d !== back);
    let next: Dir | null = null;
    if (want !== null && this.canGo(c, want) && want !== back) next = want;
    else if (exits.length === 1) next = exits[0]!;
    else if (this.dir !== null && exits.length > 1 && exits.includes(this.dir) && want === null) next = null;
    if (want !== null && next === want) this.queued = null;
    if (next === null) {
      this.dir = null;
      this.to = c;
      return;
    }
    this.dir = next;
    this.to = c + DIRS[next].dx + DIRS[next].dy * COLS;
  }
}

/**
 * A pilot for tests and the e2e bot. It cheats a little (it knows the maze), but
 * it wanders: it heads for the nearest unseen dead end or flask first when oil allows.
 * Returns the direction to queue, or null.
 */
export function pilot(s: LanternSim, wander = true): Dir | null {
  if (s.over || s.descend > 0 || s.dir !== null) return null;
  const f = s.floor;
  const dist = distances(f.open, f.exit);
  let goal = f.exit;
  const flask = f.flasks.find((c) => !s.got.has(c));
  if (wander && flask !== undefined && s.oil < MAX_OIL * 0.75) {
    const d = distances(f.open, s.cell);
    if (d[flask]! < 12) goal = flask;
  }
  const g = goal === f.exit ? dist : distances(f.open, goal);
  let best: Dir | null = null;
  for (const d of [0, 1, 2, 3] as Dir[]) {
    if (!s.canGo(s.cell, d)) continue;
    const nb = s.cell + DIRS[d].dx + DIRS[d].dy * COLS;
    if (best === null || g[nb]! < g[s.cell + DIRS[best].dx + DIRS[best].dy * COLS]!) best = d;
  }
  return best;
}
