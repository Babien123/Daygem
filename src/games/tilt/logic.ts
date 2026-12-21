import { createRng } from "@/platform/rng";

/*
 * Tilt: tip a little labyrinth board to roll a marble into its numbered holes,
 * in order. Every other open hole (and the black pits on later boards) swallows
 * the marble: it comes back where it last sank, and the clock keeps running.
 * Clear as many boards as you can in 90 seconds. Boards follow the day's seed.
 */

export const COLS = 5;
export const ROWS = 7;
export const CELL = 20;
export const W = COLS * CELL;
export const H = ROWS * CELL;
export const MR = 3.1;
export const HR = 4.3;
export const WT = 2.4;
export const ACC = 150;
export const MAXV = 115;
export const DURATION = 90;
export const SINK_T = 0.38;
export const PENALTY = 2;

export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
export interface Hole {
  x: number;
  y: number;
}
export interface Board {
  n: number;
  walls: Seg[];
  holes: Hole[];
  pits: Hole[];
  start: Hole;
}

const center = (c: number, r: number): Hole => ({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });

/**
 * Board n of the day: a sparse labyrinth on a 5 x 7 grid (a random spanning tree with
 * many extra openings, so it always connects), numbered holes on cell centres and,
 * from board 2, pits tucked into cell corners where you can roll past them.
 */
export function createBoard(seed: string, n = 1): Board {
  const r = createRng(`tilt:${seed}:${n}`);
  // Walls on the grid: h[r][c] is the wall under cell (c, r), v[r][c] the wall right of it.
  const h = Array.from({ length: ROWS - 1 }, () => Array<boolean>(COLS).fill(true));
  const v = Array.from({ length: ROWS }, () => Array<boolean>(COLS - 1).fill(true));
  const seen = Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
  const stack: [number, number][] = [[r.int(0, COLS - 1), r.int(0, ROWS - 1)]];
  seen[stack[0]![1]]![stack[0]![0]] = true;
  while (stack.length) {
    const [c, rr] = stack[stack.length - 1]!;
    const opts: [number, number][] = [];
    if (c > 0 && !seen[rr]![c - 1]) opts.push([c - 1, rr]);
    if (c < COLS - 1 && !seen[rr]![c + 1]) opts.push([c + 1, rr]);
    if (rr > 0 && !seen[rr - 1]![c]) opts.push([c, rr - 1]);
    if (rr < ROWS - 1 && !seen[rr + 1]![c]) opts.push([c, rr + 1]);
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const [nc, nr] = r.pick(opts);
    if (nc !== c) v[rr]![Math.min(c, nc)] = false;
    else h[Math.min(rr, nr)]![c] = false;
    seen[nr]![nc] = true;
    stack.push([nc, nr]);
  }
  // Open it up: later boards keep more of the maze.
  const keep = Math.min(0.62, 0.3 + n * 0.05);
  for (const row of h) for (let c = 0; c < row.length; c++) if (row[c] && r.next() > keep) row[c] = false;
  for (const row of v) for (let c = 0; c < row.length; c++) if (row[c] && r.next() > keep) row[c] = false;
  const walls: Seg[] = [];
  for (let rr = 0; rr < ROWS - 1; rr++) for (let c = 0; c < COLS; c++) if (h[rr]![c]) walls.push({ x1: c * CELL, y1: (rr + 1) * CELL, x2: (c + 1) * CELL, y2: (rr + 1) * CELL });
  for (let rr = 0; rr < ROWS; rr++) for (let c = 0; c < COLS - 1; c++) if (v[rr]![c]) walls.push({ x1: (c + 1) * CELL, y1: rr * CELL, x2: (c + 1) * CELL, y2: (rr + 1) * CELL });

  const cells = r.shuffle(Array.from({ length: COLS * ROWS }, (_, i) => i));
  const startI = cells.pop()!;
  const start = center(startI % COLS, Math.floor(startI / COLS));
  const nh = Math.min(5, 2 + Math.floor(n / 2));
  // Never put a hole in the middle of a corridor you have to roll through: dead ends and open spots only.
  const open = (i: number) => {
    const c = i % COLS;
    const rr = Math.floor(i / COLS);
    return (c > 0 && !v[rr]![c - 1] ? 1 : 0) + (c < COLS - 1 && !v[rr]![c] ? 1 : 0) + (rr > 0 && !h[rr - 1]![c] ? 1 : 0) + (rr < ROWS - 1 && !h[rr]![c] ? 1 : 0);
  };
  const holes: Hole[] = [];
  const used: number[] = [];
  const connected = (blocked: Set<number>, from: number) => {
    const seen2 = new Set([from]);
    const q = [from];
    for (let k = 0; k < q.length; k++) {
      const c = q[k]! % COLS;
      const rr = Math.floor(q[k]! / COLS);
      const nbs: number[] = [];
      if (c > 0 && !v[rr]![c - 1]) nbs.push(q[k]! - 1);
      if (c < COLS - 1 && !v[rr]![c]) nbs.push(q[k]! + 1);
      if (rr > 0 && !h[rr - 1]![c]) nbs.push(q[k]! - COLS);
      if (rr < ROWS - 1 && !h[rr]![c]) nbs.push(q[k]! + COLS);
      for (const nb of nbs) {
        if (seen2.has(nb) || blocked.has(nb)) continue;
        seen2.add(nb);
        q.push(nb);
      }
    }
    return seen2.size + blocked.size === COLS * ROWS;
  };
  // Holes not right next to the start or each other, so every hole is a little trip.
  const place = (strict: boolean) => {
    for (const i of cells) {
      if (holes.length >= nh) break;
      if (used.includes(i)) continue;
      if (strict && open(i) === 2) continue;
      // Holes never cut the board in two: you can always roll round a hole you don't want yet.
      if (strict && !connected(new Set([...used, i]), startI)) continue;
      const p = center(i % COLS, Math.floor(i / COLS));
      const prev = holes.length ? holes[holes.length - 1]! : start;
      if (Math.hypot(p.x - prev.x, p.y - prev.y) < CELL * 1.9) continue;
      if (holes.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < CELL * (strict ? 1.5 : 0.9))) continue;
      holes.push(p);
      used.push(i);
    }
  };
  place(true);
  if (holes.length < 2) place(false);
  const np = n < 2 ? 0 : Math.min(6, n);
  const pits: Hole[] = [];
  for (const i of r.shuffle(cells)) {
    if (pits.length >= np) break;
    const c = center(i % COLS, Math.floor(i / COLS));
    if (holes.some((o) => o.x === c.x && o.y === c.y) || (c.x === start.x && c.y === start.y)) continue;
    // Tucked into a corner of the cell, but never against the outer frame.
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const sx = col === 0 ? 1 : col === COLS - 1 ? -1 : r.next() < 0.5 ? -1 : 1;
    const sy = row === 0 ? 1 : row === ROWS - 1 ? -1 : r.next() < 0.5 ? -1 : 1;
    const corner = { x: c.x + sx * 4.8, y: c.y + sy * 4.8 };
    if (pits.some((o) => Math.hypot(o.x - corner.x, o.y - corner.y) < CELL)) continue;
    pits.push(corner);
  }
  return { n, walls, holes, pits, start };
}

export type TiltEvent =
  | { kind: "knock"; x: number; y: number; force: number }
  | { kind: "sink"; x: number; y: number; index: number; points: number }
  | { kind: "lost"; x: number; y: number; pit: boolean }
  | { kind: "back" }
  | { kind: "clear"; board: number; bonus: number }
  | { kind: "next"; board: number }
  | { kind: "over" };

export class TiltSim {
  seed: string;
  board: Board;
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  /** Smoothed tilt, -1..1 on each axis. */
  tx = 0;
  ty = 0;
  index = 0;
  t = 0;
  boardT = 0;
  score = 0;
  holesSunk = 0;
  boardsCleared = 0;
  misses = 0;
  over = false;
  started = false;
  /** Sinking animation: where to, how long, and whether it was the right hole. */
  sink: { x: number; y: number; t: number; good: boolean } | null = null;
  /** Between boards. */
  pause = 0;
  respawn: Hole;

  constructor(seed: string) {
    this.seed = seed;
    this.board = createBoard(seed, 1);
    this.x = this.board.start.x;
    this.y = this.board.start.y;
    this.respawn = this.board.start;
  }

  get left() {
    return Math.max(0, DURATION - this.t);
  }

  /** Set the wanted tilt (from keys or the touch stick). The board follows it smoothly. */
  input(x: number, y: number) {
    const l = Math.hypot(x, y);
    this.want = l > 1 ? [x / l, y / l] : [x, y];
    if (l > 0.05) this.started = true;
  }
  want: [number, number] = [0, 0];

  step(dt: number): TiltEvent[] {
    const ev: TiltEvent[] = [];
    if (this.over || !this.started) return ev;
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    for (let k = 0; k < n && !this.over; k++) this.sub(dt / n, ev);
    return ev;
  }

  private sub(h: number, ev: TiltEvent[]) {
    this.t += h;
    if (this.t >= DURATION) {
      this.over = true;
      ev.push({ kind: "over" });
      return;
    }
    const k = Math.min(1, h * 9);
    this.tx += (this.want[0] - this.tx) * k;
    this.ty += (this.want[1] - this.ty) * k;
    if (this.pause > 0) {
      this.pause -= h;
      if (this.pause <= 0) {
        this.board = createBoard(this.seed, this.board.n + 1);
        this.index = 0;
        this.boardT = 0;
        this.x = this.board.start.x;
        this.y = this.board.start.y;
        this.vx = this.vy = 0;
        this.respawn = this.board.start;
        this.sink = null;
        ev.push({ kind: "next", board: this.board.n });
      }
      return;
    }
    this.boardT += h;
    if (this.sink) {
      const s = this.sink;
      s.t += h;
      this.x += (s.x - this.x) * Math.min(1, h * 14);
      this.y += (s.y - this.y) * Math.min(1, h * 14);
      if (s.t < SINK_T) return;
      this.sink = null;
      if (s.good) {
        const points = 25;
        this.score += points;
        this.holesSunk++;
        this.index++;
        this.respawn = { x: s.x, y: s.y };
        ev.push({ kind: "sink", x: s.x, y: s.y, index: this.index, points });
        if (this.index >= this.board.holes.length) {
          const bonus = 40 + Math.max(0, Math.round((18 - this.boardT) * 3));
          this.score += bonus;
          this.boardsCleared++;
          this.pause = 0.9;
          ev.push({ kind: "clear", board: this.board.n, bonus });
        }
      } else {
        this.x = this.respawn.x;
        this.y = this.respawn.y;
        this.vx = this.vy = 0;
        ev.push({ kind: "back" });
      }
      return;
    }
    this.vx += this.tx * ACC * h;
    this.vy += this.ty * ACC * h;
    const damp = 1 - Math.min(1, h * 0.9);
    this.vx *= damp;
    this.vy *= damp;
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > MAXV) {
      this.vx *= MAXV / sp;
      this.vy *= MAXV / sp;
    }
    this.x += this.vx * h;
    this.y += this.vy * h;
    this.collide(ev);
    // The hole to aim for pulls a little when you're close; the others just swallow you.
    const target = this.board.holes[this.index];
    if (target) {
      const d = Math.hypot(target.x - this.x, target.y - this.y);
      if (d < HR * 0.85) {
        this.sink = { x: target.x, y: target.y, t: 0, good: true };
        return;
      }
      if (d < HR * 2) {
        const f = 260 * (1 - d / (HR * 2));
        this.vx += ((target.x - this.x) / (d || 1)) * f * h;
        this.vy += ((target.y - this.y) / (d || 1)) * f * h;
      }
    }
    const traps = this.board.holes.slice(this.index + 1).map((p) => ({ ...p, pit: false })).concat(this.board.pits.map((p) => ({ ...p, pit: true })));
    for (const p of traps) {
      if (Math.hypot(p.x - this.x, p.y - this.y) < HR * 0.7) {
        this.misses++;
        this.t = Math.min(DURATION - 0.01, this.t + PENALTY);
        this.sink = { x: p.x, y: p.y, t: 0, good: false };
        ev.push({ kind: "lost", x: p.x, y: p.y, pit: p.pit });
        return;
      }
    }
  }

  private collide(ev: TiltEvent[]) {
    const rad = MR + WT / 2;
    let hit = 0;
    let hx = 0;
    let hy = 0;
    for (const w of this.board.walls) {
      const dx = w.x2 - w.x1;
      const dy = w.y2 - w.y1;
      const l2 = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((this.x - w.x1) * dx + (this.y - w.y1) * dy) / l2));
      const cx = w.x1 + dx * t;
      const cy = w.y1 + dy * t;
      let nx = this.x - cx;
      let ny = this.y - cy;
      const d = Math.hypot(nx, ny);
      if (d >= rad || d < 1e-6) continue;
      nx /= d;
      ny /= d;
      this.x = cx + nx * rad;
      this.y = cy + ny * rad;
      const vn = this.vx * nx + this.vy * ny;
      if (vn < 0) {
        this.vx -= 1.45 * vn * nx;
        this.vy -= 1.45 * vn * ny;
        if (-vn > hit) {
          hit = -vn;
          hx = cx;
          hy = cy;
        }
      }
    }
    // Outer frame.
    const bounce = (v: number) => {
      if (-v > hit) hit = -v;
      return -v * 0.45;
    };
    if (this.x < MR + WT / 2) {
      this.x = MR + WT / 2;
      if (this.vx < 0) {
        hx = 0;
        hy = this.y;
        this.vx = bounce(this.vx);
      }
    } else if (this.x > W - MR - WT / 2) {
      this.x = W - MR - WT / 2;
      if (this.vx > 0) {
        hx = W;
        hy = this.y;
        this.vx = bounce(-this.vx) * -1;
      }
    }
    if (this.y < MR + WT / 2) {
      this.y = MR + WT / 2;
      if (this.vy < 0) {
        hx = this.x;
        hy = 0;
        this.vy = bounce(this.vy);
      }
    } else if (this.y > H - MR - WT / 2) {
      this.y = H - MR - WT / 2;
      if (this.vy > 0) {
        hx = this.x;
        hy = H;
        this.vy = bounce(-this.vy) * -1;
      }
    }
    if (hit > 35) ev.push({ kind: "knock", x: hx, y: hy, force: Math.min(1, hit / MAXV) });
  }
}

/** Grid cell of a point. */
const cellOf = (x: number, y: number): [number, number] => [Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL))), Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)))];

/** Whether a wall stands between two neighbouring cells. */
function blocked(b: Board, c: number, r: number, nc: number, nr: number) {
  if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) return true;
  return b.walls.some((w) =>
    nc !== c
      ? w.x1 === w.x2 && w.x1 === Math.max(c, nc) * CELL && Math.min(w.y1, w.y2) === r * CELL
      : w.y1 === w.y2 && w.y1 === Math.max(r, nr) * CELL && Math.min(w.x1, w.x2) === c * CELL,
  );
}

/** Shortest path of cells (BFS) from one cell to another, start included. */
export function route(b: Board, from: [number, number], to: [number, number], avoid: Set<number> = new Set()): [number, number][] {
  const key = (c: number, r: number) => r * COLS + c;
  const prev = new Map<number, number>([[key(...from), -1]]);
  const q: [number, number][] = [from];
  while (q.length) {
    const [c, r] = q.shift()!;
    if (c === to[0] && r === to[1]) break;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = c + dc;
      const nr = r + dr;
      if (blocked(b, c, r, nc, nr) || prev.has(key(nc, nr)) || (avoid.has(key(nc, nr)) && !(nc === to[0] && nr === to[1]))) continue;
      prev.set(key(nc, nr), key(c, r));
      q.push([nc, nr]);
    }
  }
  const out: [number, number][] = [];
  let k: number | undefined = key(...to);
  if (!prev.has(k)) return [from];
  while (k !== undefined && k !== -1) {
    out.unshift([k % COLS, Math.floor(k / COLS)]);
    k = prev.get(k);
  }
  return out;
}

/**
 * A steady player for tests and the e2e bot: follow the BFS route cell by cell,
 * stay away from traps, brake before the target. Returns the tilt to apply.
 */
export function pilot(s: TiltSim): [number, number] {
  const target = s.board.holes[s.index];
  if (!target || s.sink || s.pause > 0 || s.over) return [0, 0];
  const here = cellOf(s.x, s.y);
  const avoid = new Set(s.board.holes.slice(s.index + 1).map((p) => { const [c, r] = cellOf(p.x, p.y); return r * COLS + c; }));
  let path = route(s.board, here, cellOf(target.x, target.y), avoid);
  if (path.length < 2) path = route(s.board, here, cellOf(target.x, target.y));
  const traps = s.board.holes.slice(s.index + 1).concat(s.board.pits);
  const at = (k: number) => {
    const [c, r] = path[Math.min(k, path.length - 1)]!;
    return k >= path.length - 1 ? { x: target.x, y: target.y } : { x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 };
  };
  let goal = path.length > 1 ? at(1) : { x: target.x, y: target.y };
  // A trap on (or right next to) the waypoint: pass beside it instead.
  for (const p of traps) {
    const d = Math.hypot(p.x - goal.x, p.y - goal.y);
    if (d < 7.5) {
      const tx = goal.x - s.x;
      const ty = goal.y - s.y;
      const tl = Math.hypot(tx, ty) || 1;
      let px = -ty / tl;
      let py = tx / tl;
      if ((p.x - goal.x) * px + (p.y - goal.y) * py > 0) {
        px = -px;
        py = -py;
      }
      goal = { x: goal.x + px * (7.5 - d * 0.5), y: goal.y + py * (7.5 - d * 0.5) };
    }
  }
  const dx = goal.x - s.x;
  const dy = goal.y - s.y;
  const dist = Math.hypot(dx, dy) || 1;
  const want = Math.min(path.length > 2 ? 45 : 32, dist * 3);
  let wx = (dx / dist) * want;
  let wy = (dy / dist) * want;
  // Traps push the wanted velocity away from them when close.
  for (const p of traps) {
    const tx = s.x - p.x;
    const ty = s.y - p.y;
    const d = Math.hypot(tx, ty) || 0.01;
    if (d < 10) {
      wx += (tx / d) * (10 - d) * 7;
      wy += (ty / d) * (10 - d) * 7;
    }
  }
  const ax = (wx - s.vx) * 0.08;
  const ay = (wy - s.vy) * 0.08;
  const l = Math.hypot(ax, ay);
  return l > 1 ? [ax / l, ay / l] : [ax, ay];
}
