import { createRng, type Rng } from "@/platform/rng";

/*
 * Putt: six holes of mini golf on a 100 x 140 field. Pull back from the ball
 * and let go to putt. Walls bounce, sand slows, water costs a stroke and puts
 * the ball back, a windmill bar spins in the way. The course (order, mirror
 * and positions of the six layouts) follows the day's seed.
 * Points per hole by strokes: 1 = 300, 2 = 200, 3 = 130, 4 = 80, 5 = 40, 6+ = 20.
 * After MAX_STROKES the ball is picked up.
 */

export const W = 100;
export const H = 140;
export const BALL_R = 1.9;
export const CUP_R = 3;
export const MAX_V = 165;
export const MAX_PULL = 34;
export const MAX_STROKES = 7;
export const HOLES = 6;
const WALL_T = 1.6;
const STEP = 1 / 240;

export interface Pt {
  x: number;
  y: number;
}
export interface Seg {
  a: Pt;
  b: Pt;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Bumper {
  x: number;
  y: number;
  r: number;
}
export interface Spinner {
  x: number;
  y: number;
  len: number;
  speed: number;
}
export interface Hole {
  name: string;
  par: number;
  tee: Pt;
  cup: Pt;
  walls: Seg[];
  bumpers: Bumper[];
  sand: Rect[];
  water: Rect[];
  spinner: Spinner | null;
}

export function holePoints(strokes: number) {
  return [0, 300, 200, 130, 80, 40][strokes] ?? 20;
}

const seg = (ax: number, ay: number, bx: number, by: number): Seg => ({ a: { x: ax, y: ay }, b: { x: bx, y: by } });
export function rectSegs(r: Rect): Seg[] {
  return [seg(r.x, r.y, r.x + r.w, r.y), seg(r.x + r.w, r.y, r.x + r.w, r.y + r.h), seg(r.x + r.w, r.y + r.h, r.x, r.y + r.h), seg(r.x, r.y + r.h, r.x, r.y)];
}
const BORDER: Seg[] = [seg(2, 2, W - 2, 2), seg(W - 2, 2, W - 2, H - 2), seg(W - 2, H - 2, 2, H - 2), seg(2, H - 2, 2, 2)];

type Layout = (r: Rng) => Omit<Hole, "name"> & { name: string };

const LAYOUTS: Layout[] = [
  // A wall across the middle with one gap.
  (r) => {
    const gx = r.range(22, 78);
    const y = r.range(62, 76);
    return {
      name: "The Gate",
      par: 2,
      tee: { x: r.range(30, 70), y: 122 },
      cup: { x: r.range(22, 78), y: r.range(20, 30) },
      walls: [seg(2, y, gx - 11, y), seg(gx + 11, y, W - 2, y)],
      bumpers: [],
      sand: [{ x: gx - 14, y: y - 22, w: 28, h: 10 }],
      water: [],
      spinner: null,
    };
  },
  // Dogleg: go up the right side, come back left at the top.
  (r) => {
    const y = r.range(64, 74);
    const end = r.range(60, 68);
    return {
      name: "Dogleg",
      par: 3,
      tee: { x: 20, y: 122 },
      cup: { x: r.range(16, 26), y: r.range(22, 32) },
      walls: [seg(2, y, end, y), seg(end, y, end, y + 10)],
      bumpers: [{ x: 84, y: 22, r: 4 }],
      sand: [{ x: 4, y: y + 2, w: 30, h: 12 }],
      water: [],
      spinner: null,
    };
  },
  // A pond in the middle: go round either side.
  (r) => {
    const w = r.range(48, 58);
    const x = 50 - w / 2 + r.range(-6, 6);
    return {
      name: "Pond",
      par: 3,
      tee: { x: 50, y: 124 },
      cup: { x: r.range(40, 60), y: 20 },
      walls: [],
      bumpers: [],
      sand: [{ x: 38, y: 30, w: 24, h: 8 }],
      water: [{ x, y: 50, w, h: r.range(32, 40) }],
      spinner: null,
    };
  },
  // A spinning bar between two funnel walls.
  (r) => {
    const y = r.range(64, 72);
    return {
      name: "Windmill",
      par: 2,
      tee: { x: r.range(40, 60), y: 124 },
      cup: { x: r.range(36, 64), y: r.range(18, 28) },
      walls: [seg(2, y - 6, 38, y), seg(W - 2, y - 6, 62, y), seg(2, y + 30, 18, y + 26), seg(W - 2, y + 30, 82, y + 26)],
      bumpers: [],
      sand: [],
      water: [],
      spinner: { x: 50, y, len: 30, speed: r.range(1.4, 2.0) * (r.next() < 0.5 ? 1 : -1) },
    };
  },
  // Bumpers scattered in front of the cup.
  (r) => {
    const bumpers: Bumper[] = [];
    const tries = 40;
    for (let i = 0; i < tries && bumpers.length < 5; i++) {
      const b = { x: r.range(18, 82), y: r.range(40, 92), r: r.range(3.5, 5) };
      if (bumpers.every((o) => Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r + 9)) bumpers.push(b);
    }
    return {
      name: "Pinball",
      par: 2,
      tee: { x: r.range(30, 70), y: 124 },
      cup: { x: r.range(30, 70), y: 22 },
      walls: [],
      bumpers,
      sand: [{ x: 4, y: 12, w: 20, h: 26 }, { x: W - 24, y: 12, w: 20, h: 26 }],
      water: [],
      spinner: null,
    };
  },
  // Zigzag: two half walls, alternating sides.
  (r) => {
    const y1 = r.range(90, 98);
    const y2 = r.range(48, 56);
    return {
      name: "Zigzag",
      par: 3,
      tee: { x: 80, y: 124 },
      cup: { x: r.range(70, 84), y: r.range(18, 26) },
      walls: [seg(W - 2, y1, 34, y1), seg(2, y2, 66, y2)],
      bumpers: [],
      sand: [],
      water: [{ x: 4, y: y1 + 6, w: 18, h: 18 }],
      spinner: null,
    };
  },
];

const mirror = (h: Hole): Hole => {
  const mx = (p: Pt) => ({ x: W - p.x, y: p.y });
  const mr = (r: Rect) => ({ ...r, x: W - r.x - r.w });
  return {
    ...h,
    tee: mx(h.tee),
    cup: mx(h.cup),
    walls: h.walls.map((s) => ({ a: mx(s.a), b: mx(s.b) })),
    bumpers: h.bumpers.map((b) => ({ ...b, x: W - b.x })),
    sand: h.sand.map(mr),
    water: h.water.map(mr),
    spinner: h.spinner ? { ...h.spinner, x: W - h.spinner.x, speed: -h.spinner.speed } : null,
  };
};

/** The day's six holes: every layout once, shuffled, some mirrored. */
export function createCourse(seed: string): Hole[] {
  const r = createRng(`putt:${seed}`);
  const order = r.shuffle(LAYOUTS.map((_, i) => i));
  // Easiest first: keep a par-2 opener.
  const first = order.findIndex((i) => LAYOUTS[i]!(createRng("probe")).par === 2);
  if (first > 0) [order[0], order[first]] = [order[first]!, order[0]!];
  return order.slice(0, HOLES).map((i) => {
    const h = LAYOUTS[i]!(r);
    return r.next() < 0.5 ? mirror(h) : h;
  });
}

export function inRect(p: Pt, r: Rect) {
  return p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
}

export function spinnerSeg(s: Spinner, t: number): Seg {
  const ang = s.speed * t;
  const dx = (Math.cos(ang) * s.len) / 2;
  const dy = (Math.sin(ang) * s.len) / 2;
  return seg(s.x - dx, s.y - dy, s.x + dx, s.y + dy);
}

export type PuttEvent =
  | { kind: "wall"; speed: number }
  | { kind: "bumper"; x: number; y: number }
  | { kind: "water"; x: number; y: number }
  | { kind: "lip" }
  | { kind: "sink"; strokes: number; points: number; hole: number }
  | { kind: "pickup"; strokes: number; points: number; hole: number }
  | { kind: "stop" }
  | { kind: "over" };

export interface HoleResult {
  strokes: number;
  points: number;
  par: number;
}

export class PuttSim {
  course: Hole[];
  hole = 0;
  ball: Pt;
  v = { x: 0, y: 0 };
  strokes = 0;
  score = 0;
  results: HoleResult[] = [];
  moving = false;
  sinking = 0;
  over = false;
  t = 0;
  private last: Pt;
  private acc = 0;

  constructor(seed: string) {
    this.course = createCourse(seed);
    this.ball = { ...this.course[0]!.tee };
    this.last = { ...this.ball };
  }

  get current(): Hole {
    return this.course[this.hole]!;
  }

  /** Putt from a pull-back vector (field units). Returns false if not allowed. */
  shoot(dx: number, dy: number): boolean {
    if (this.moving || this.over || this.sinking) return false;
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return false;
    const p = Math.min(1, len / MAX_PULL);
    const speed = MAX_V * p * p * 0.35 + MAX_V * p * 0.65;
    this.v = { x: (dx / len) * speed, y: (dy / len) * speed };
    this.last = { ...this.ball };
    this.strokes++;
    this.moving = true;
    return true;
  }

  /** Start the next hole after a sink or pickup. */
  nextHole(): PuttEvent[] {
    if (this.over || !this.sinking) return [];
    this.sinking = 0;
    this.hole++;
    if (this.hole >= this.course.length) {
      this.hole = this.course.length - 1;
      this.over = true;
      return [{ kind: "over" }];
    }
    this.strokes = 0;
    this.ball = { ...this.current.tee };
    this.last = { ...this.ball };
    this.v = { x: 0, y: 0 };
    return [];
  }

  private finishHole(kind: "sink" | "pickup", ev: PuttEvent[]) {
    const points = kind === "sink" ? holePoints(this.strokes) : 0;
    this.score += points;
    this.results.push({ strokes: kind === "sink" ? this.strokes : MAX_STROKES + 1, points, par: this.current.par });
    this.sinking = 1;
    this.moving = false;
    this.v = { x: 0, y: 0 };
    ev.push({ kind, strokes: this.strokes, points, hole: this.hole });
  }

  step(dt: number): PuttEvent[] {
    const ev: PuttEvent[] = [];
    if (this.over) return ev;
    this.acc += dt;
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.t += STEP;
      if (this.moving) this.tick(STEP, ev);
      else if (!this.sinking && this.current.spinner) this.collideSeg(spinnerSeg(this.current.spinner, this.t), ev, true);
    }
    return ev;
  }

  private tick(dt: number, ev: PuttEvent[]) {
    const h = this.current;
    const b = this.ball;
    const sand = h.sand.some((r) => inRect(b, r));
    const k = sand ? 3.2 : 0.75;
    const lin = sand ? 70 : 20;
    let sp = Math.hypot(this.v.x, this.v.y);
    const ns = Math.max(0, sp - (sp * k + lin) * dt);
    if (sp > 0) {
      this.v.x *= ns / sp;
      this.v.y *= ns / sp;
    }
    sp = ns;
    // Cup: slow enough falls in, a fast ball rattles over the lip.
    const dc = Math.hypot(b.x - h.cup.x, b.y - h.cup.y);
    if (dc < CUP_R) {
      if (sp < 75) {
        b.x = h.cup.x;
        b.y = h.cup.y;
        this.finishHole("sink", ev);
        return;
      }
      // Pull toward the cup a little: lip-outs bend the line.
      const pull = 140 * dt;
      this.v.x += ((h.cup.x - b.x) / dc) * pull;
      this.v.y += ((h.cup.y - b.y) / dc) * pull;
      if (dc < 0.6) ev.push({ kind: "lip" });
    }
    if (sp < 2.5) {
      this.v = { x: 0, y: 0 };
      this.moving = false;
      ev.push({ kind: "stop" });
      if (this.strokes >= MAX_STROKES) this.finishHole("pickup", ev);
      return;
    }
    b.x += this.v.x * dt;
    b.y += this.v.y * dt;
    // Water: back to where the putt started, stroke counts.
    if (h.water.some((r) => inRect(b, r))) {
      ev.push({ kind: "water", x: b.x, y: b.y });
      this.ball = { ...this.last };
      this.v = { x: 0, y: 0 };
      this.moving = false;
      if (this.strokes >= MAX_STROKES) this.finishHole("pickup", ev);
      return;
    }
    const segs = [...BORDER, ...h.walls];
    if (h.spinner) segs.push(spinnerSeg(h.spinner, this.t));
    for (const s of segs) this.collideSeg(s, ev, s === segs[segs.length - 1] && !!h.spinner);
    for (const o of h.bumpers) {
      const dx = b.x - o.x;
      const dy = b.y - o.y;
      const d = Math.hypot(dx, dy);
      if (d < o.r + BALL_R && d > 0) {
        const nx = dx / d;
        const ny = dy / d;
        b.x = o.x + nx * (o.r + BALL_R);
        b.y = o.y + ny * (o.r + BALL_R);
        const vn = this.v.x * nx + this.v.y * ny;
        if (vn < 0) {
          this.v.x -= 2 * vn * nx;
          this.v.y -= 2 * vn * ny;
          // Bumpers kick: at least 70 units/s out.
          const out = this.v.x * nx + this.v.y * ny;
          if (out < 70) {
            this.v.x += nx * (70 - out);
            this.v.y += ny * (70 - out);
          }
          ev.push({ kind: "bumper", x: o.x, y: o.y });
        }
      }
    }
  }

  private collideSeg(s: Seg, ev: PuttEvent[], spinning: boolean) {
    const b = this.ball;
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((b.x - s.a.x) * dx + (b.y - s.a.y) * dy) / l2)) : 0;
    const px = s.a.x + dx * t;
    const py = s.a.y + dy * t;
    let nx = b.x - px;
    let ny = b.y - py;
    const d = Math.hypot(nx, ny);
    const min = BALL_R + WALL_T / 2;
    if (d >= min) return;
    if (d < 1e-6) {
      nx = -dy;
      ny = dx;
    }
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    b.x = px + nx * min;
    b.y = py + ny * min;
    const vn = this.v.x * nx + this.v.y * ny;
    // The windmill bar pushes with its own speed at the contact point.
    let push = 0;
    if (spinning && this.current.spinner) {
      const sp = this.current.spinner;
      const rx = px - sp.x;
      const ry = py - sp.y;
      push = (-sp.speed * ry) * nx + (sp.speed * rx) * ny;
    }
    if (vn < push) {
      const e = 0.78;
      this.v.x += (push - vn) * (1 + e) * nx * (vn < 0 ? 1 : 0.5);
      this.v.y += (push - vn) * (1 + e) * ny * (vn < 0 ? 1 : 0.5);
      if (Math.abs(vn) > 12) ev.push({ kind: "wall", speed: Math.abs(vn) });
      if (!this.moving) this.moving = true;
    }
  }
}

/** Aim helper for tests and bots: a pull vector that sends the ball at `target`. */
export function pullToward(from: Pt, target: Pt, pull: number): Pt {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: (dx / l) * pull, y: (dy / l) * pull };
}
