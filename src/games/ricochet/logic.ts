import { createRng, type Rng } from "@/platform/rng";

/**
 * Ricochet: a gem-brick breaker. Keep the ball alive with your paddle and
 * shatter every breakable brick to clear the level. Breaking bricks in a row
 * without touching the paddle builds a combo. Some bricks drop power-ups.
 * Levels are generated from the day's seed, so everyone faces the same walls.
 * The field is 100 units wide and 140 tall.
 */

export const W = 100;
export const H = 140;
export const PADDLE_Y = 128;
export const PADDLE_H = 3;
export const PADDLE_W = 20;
export const WIDE_W = 30;
export const BALL_R = 1.8;
export const LIVES = 3;
export const COLS = 8;
export const BRICK_W = 11;
export const BRICK_H = 4.6;
export const BRICK_GAP = 0.6;
export const TOP = 14;
export const LEFT = (W - (COLS * BRICK_W + (COLS - 1) * BRICK_GAP)) / 2;
export const MAX_ANGLE = (64 * Math.PI) / 180;

export type BrickKind = "gem" | "tough" | "stone" | "power";
export interface Brick {
  x: number;
  y: number;
  hp: number;
  kind: BrickKind;
  color: number;
}
export type PowerKind = "multi" | "wide" | "slow" | "life";
export interface Power {
  x: number;
  y: number;
  kind: PowerKind;
}
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export type RicochetEvent =
  | { kind: "brick"; brick: Brick; broke: boolean; points: number; combo: number }
  | { kind: "paddle"; x: number }
  | { kind: "wall"; x: number; y: number }
  | { kind: "stone"; x: number; y: number }
  | { kind: "power"; power: Power }
  | { kind: "lost"; livesLeft: number }
  | { kind: "level"; level: number; bonus: number }
  | { kind: "over" };

export const brickPoints = (combo: number) => 10 * Math.min(8, 1 + Math.floor(combo / 3));

/** Mirror-symmetric layouts that get denser and tougher level by level. */
export function createLevel(seed: string, level: number): Brick[] {
  const rng: Rng = createRng(`ricochet:${seed}:${level}`);
  const rows = Math.min(8, 4 + level);
  const bricks: Brick[] = [];
  const shape = rng.int(0, 4);
  const half = COLS / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < half; c++) {
      let on = true;
      if (shape === 1) on = (r + c) % 2 === 0 || r < 2;
      if (shape === 2) on = c >= r - 2 || r < 2; // a funnel
      if (shape === 3) on = !(r % 3 === 2 && c > 0);
      if (shape === 4) on = c !== 1 || r % 2 === 0;
      if (rng.next() < 0.08) on = !on;
      if (!on) continue;
      let kind: BrickKind = "gem";
      let hp = 1;
      const roll = rng.next();
      if (level >= 3 && r >= 2 && roll < 0.05 + level * 0.015) (kind = "stone"), (hp = 99);
      else if (roll < 0.15 + level * 0.06) (kind = "tough"), (hp = 2);
      else if (roll > 0.9) kind = "power";
      const color = (r + level) % 6;
      for (const cc of [c, COLS - 1 - c]) bricks.push({ x: LEFT + cc * (BRICK_W + BRICK_GAP), y: TOP + r * (BRICK_H + BRICK_GAP), hp, kind, color });
    }
  }
  return bricks;
}

export class RicochetSim {
  paddle = W / 2;
  balls: Ball[] = [];
  bricks: Brick[];
  powers: Power[] = [];
  level = 1;
  lives = LIVES;
  score = 0;
  combo = 0;
  broken = 0;
  /** seconds until the ball launches */
  wait = 1;
  wide = 0;
  slow = 0;
  over = false;
  /** seconds of pause between levels */
  clearing = 0;
  private rng: Rng;
  private hits = 0;

  constructor(readonly seed: string) {
    this.rng = createRng(`ricochet-play:${seed}`);
    this.bricks = createLevel(seed, 1);
    this.serve();
  }

  get paddleW() {
    return this.wide > 0 ? WIDE_W : PADDLE_W;
  }
  get baseSpeed() {
    return Math.min(118, 66 + this.level * 6 + this.hits * 0.6);
  }
  get speed() {
    return this.baseSpeed * (this.slow > 0 ? 0.68 : 1);
  }
  get breakable() {
    return this.bricks.filter((b) => b.kind !== "stone").length;
  }

  private serve() {
    const a = this.rng.range(-0.45, 0.45);
    this.balls = [{ x: this.paddle, y: PADDLE_Y - BALL_R - 0.5, vx: Math.sin(a), vy: -Math.cos(a) }];
    this.wait = 1;
  }

  movePaddle(x: number) {
    const hw = this.paddleW / 2;
    this.paddle = Math.max(hw, Math.min(W - hw, x));
  }

  step(dt: number): RicochetEvent[] {
    const ev: RicochetEvent[] = [];
    if (this.over) return ev;
    this.wide = Math.max(0, this.wide - dt);
    this.slow = Math.max(0, this.slow - dt);
    if (this.clearing > 0) {
      this.clearing -= dt;
      if (this.clearing <= 0) {
        this.level++;
        this.bricks = createLevel(this.seed, this.level);
        this.hits = 0;
        this.serve();
      }
      return ev;
    }
    if (this.wait > 0) {
      this.wait -= dt;
      for (const b of this.balls) b.x = this.paddle;
      return ev;
    }
    // Power-ups fall.
    for (let i = this.powers.length - 1; i >= 0; i--) {
      const p = this.powers[i]!;
      p.y += 34 * dt;
      if (p.y > PADDLE_Y - 2 && p.y < PADDLE_Y + 5 && Math.abs(p.x - this.paddle) < this.paddleW / 2 + 3) {
        this.powers.splice(i, 1);
        this.collect(p);
        ev.push({ kind: "power", power: p });
      } else if (p.y > H + 5) this.powers.splice(i, 1);
    }
    const n = Math.ceil((this.speed * dt) / 1.2);
    for (let k = 0; k < n && !this.over; k++) this.sub(dt / n, ev);
    if (!this.over && this.breakable === 0 && this.clearing <= 0) {
      const bonus = 150 + 100 * this.level + 25 * this.lives;
      this.score += bonus;
      this.clearing = 1.6;
      this.powers = [];
      this.balls = [];
      ev.push({ kind: "level", level: this.level, bonus });
    }
    return ev;
  }

  private collect(p: Power) {
    if (p.kind === "wide") this.wide = 12;
    if (p.kind === "slow") this.slow = 8;
    if (p.kind === "life") this.lives = Math.min(5, this.lives + 1);
    if (p.kind === "multi" && this.balls.length) {
      const src = this.balls[0]!;
      for (const a of [-0.5, 0.5]) {
        const ang = Math.atan2(src.vx, -src.vy) + a;
        this.balls.push({ x: src.x, y: src.y, vx: Math.sin(ang), vy: -Math.abs(Math.cos(ang)) });
      }
    }
  }

  private sub(dt: number, ev: RicochetEvent[]) {
    const sp = this.speed;
    for (let bi = this.balls.length - 1; bi >= 0; bi--) {
      const b = this.balls[bi]!;
      b.x += b.vx * sp * dt;
      b.y += b.vy * sp * dt;
      if (b.x < BALL_R) (b.x = BALL_R), (b.vx = Math.abs(b.vx)), ev.push({ kind: "wall", x: b.x, y: b.y });
      if (b.x > W - BALL_R) (b.x = W - BALL_R), (b.vx = -Math.abs(b.vx)), ev.push({ kind: "wall", x: b.x, y: b.y });
      if (b.y < BALL_R) (b.y = BALL_R), (b.vy = Math.abs(b.vy)), ev.push({ kind: "wall", x: b.x, y: b.y });
      // Paddle: the hit point sets the angle.
      const hw = this.paddleW / 2;
      if (b.vy > 0 && b.y + BALL_R >= PADDLE_Y && b.y + BALL_R <= PADDLE_Y + PADDLE_H + 2.5 && Math.abs(b.x - this.paddle) <= hw + BALL_R) {
        const off = Math.max(-1, Math.min(1, (b.x - this.paddle) / hw));
        const a = off * MAX_ANGLE;
        b.vx = Math.sin(a);
        b.vy = -Math.cos(a);
        b.y = PADDLE_Y - BALL_R;
        this.combo = 0;
        this.hits++;
        ev.push({ kind: "paddle", x: b.x });
      }
      // Bricks: find the first overlap and bounce off the shallow side.
      for (let i = 0; i < this.bricks.length; i++) {
        const k = this.bricks[i]!;
        const cx = Math.max(k.x, Math.min(b.x, k.x + BRICK_W));
        const cy = Math.max(k.y, Math.min(b.y, k.y + BRICK_H));
        const dx = b.x - cx;
        const dy = b.y - cy;
        if (dx * dx + dy * dy > BALL_R * BALL_R) continue;
        const overX = Math.min(b.x + BALL_R - k.x, k.x + BRICK_W - (b.x - BALL_R));
        const overY = Math.min(b.y + BALL_R - k.y, k.y + BRICK_H - (b.y - BALL_R));
        if (overX < overY) {
          b.vx = b.x < k.x + BRICK_W / 2 ? -Math.abs(b.vx) : Math.abs(b.vx);
          b.x += b.vx * overX;
        } else {
          b.vy = b.y < k.y + BRICK_H / 2 ? -Math.abs(b.vy) : Math.abs(b.vy);
          b.y += b.vy * overY;
        }
        if (k.kind === "stone") {
          ev.push({ kind: "stone", x: b.x, y: b.y });
          break;
        }
        k.hp--;
        const broke = k.hp <= 0;
        let points = 0;
        if (broke) {
          this.combo++;
          points = brickPoints(this.combo) * (k.kind === "tough" ? 2 : 1);
          this.score += points;
          this.broken++;
          this.bricks.splice(i, 1);
          if (k.kind === "power") {
            const roll = this.rng.next();
            const kind: PowerKind = roll < 0.4 ? "multi" : roll < 0.7 ? "wide" : roll < 0.92 ? "slow" : "life";
            this.powers.push({ x: k.x + BRICK_W / 2, y: k.y + BRICK_H / 2, kind });
          }
        }
        ev.push({ kind: "brick", brick: k, broke, points, combo: this.combo });
        break;
      }
      // Keep the ball from getting stuck going nearly flat.
      if (Math.abs(b.vy) < 0.22) {
        b.vy = b.vy < 0 ? -0.22 : 0.22;
        const m = Math.hypot(b.vx, b.vy);
        b.vx /= m;
        b.vy /= m;
      }
      if (b.y - BALL_R > H) this.balls.splice(bi, 1);
    }
    if (!this.balls.length && this.clearing <= 0) {
      this.lives--;
      this.combo = 0;
      this.powers = [];
      this.wide = 0;
      this.slow = 0;
      ev.push({ kind: "lost", livesLeft: this.lives });
      if (this.lives <= 0) {
        this.over = true;
        ev.push({ kind: "over" });
      } else this.serve();
    }
  }
}
