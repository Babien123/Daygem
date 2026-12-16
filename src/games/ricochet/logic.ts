import { createRng, type Rng } from "@/platform/rng";

/**
 * Ricochet: keep the ball in play with your paddle and steer it into the gem.
 * Each gem speeds the ball up. Three balls. Gems in a row without losing a ball pay more.
 * The field is 100 units wide and 140 tall.
 */

export const W = 100;
export const H = 140;
export const PADDLE_Y = 126;
export const PADDLE_H = 3;
export const PADDLE_W = 22;
export const BALL_R = 2;
export const LIVES = 3;
export const START_SPEED = 72;
export const MAX_SPEED = 150;
/** Max bounce angle off the paddle edge, from vertical. */
export const MAX_ANGLE = (62 * Math.PI) / 180;

export interface Gem {
  x: number;
  y: number;
  r: number;
}

export function gemPoints(streak: number): number {
  return 50 + 10 * Math.min(streak, 20);
}

export type RicochetEvent =
  | { kind: "gem"; gem: Gem; points: number; streak: number }
  | { kind: "paddle" }
  | { kind: "wall" }
  | { kind: "lost"; livesLeft: number };

export class RicochetSim {
  paddle = W / 2;
  bx = W / 2;
  by = PADDLE_Y - 20;
  vx = 0;
  vy = 0;
  speed = START_SPEED;
  lives = LIVES;
  gems = 0;
  streak = 0;
  /** seconds until the ball launches (after a start or a lost ball) */
  wait = 0.9;
  over = false;
  gem: Gem;
  private rng: Rng;

  constructor(seed: string) {
    this.rng = createRng(`ricochet:${seed}`);
    this.gem = this.nextGem();
    this.serve();
  }

  private nextGem(): Gem {
    const r = Math.max(3.2, 5 - this.gems * 0.06);
    // Keep the new gem away from where the ball is, so it's a shot, not a gift.
    for (let k = 0; k < 20; k++) {
      const g = { x: this.rng.range(10, W - 10), y: this.rng.range(14, 78), r };
      if (Math.hypot(g.x - this.bx, g.y - this.by) > 30) return g;
    }
    return { x: W - this.bx, y: 30, r };
  }

  private serve() {
    this.bx = this.paddle;
    this.by = PADDLE_Y - 14;
    const a = this.rng.range(-0.5, 0.5);
    this.vx = Math.sin(a) * this.speed;
    this.vy = -Math.cos(a) * this.speed;
    this.wait = 0.9;
  }

  movePaddle(x: number) {
    this.paddle = Math.max(PADDLE_W / 2, Math.min(W - PADDLE_W / 2, x));
    if (this.wait > 0) this.bx = this.paddle;
  }

  step(dt: number): RicochetEvent[] {
    if (this.over) return [];
    const ev: RicochetEvent[] = [];
    if (this.wait > 0) {
      this.wait -= dt;
      this.bx = this.paddle;
      return ev;
    }
    // Sub-steps so a fast ball can't tunnel through the paddle.
    const n = Math.ceil((this.speed * dt) / 1.5);
    for (let i = 0; i < n && !this.over; i++) this.sub(dt / n, ev);
    return ev;
  }

  private sub(dt: number, ev: RicochetEvent[]) {
    this.bx += this.vx * dt;
    this.by += this.vy * dt;
    if (this.bx < BALL_R) (this.bx = BALL_R), (this.vx = Math.abs(this.vx)), ev.push({ kind: "wall" });
    if (this.bx > W - BALL_R) (this.bx = W - BALL_R), (this.vx = -Math.abs(this.vx)), ev.push({ kind: "wall" });
    if (this.by < BALL_R) (this.by = BALL_R), (this.vy = Math.abs(this.vy)), ev.push({ kind: "wall" });

    // Paddle.
    if (this.vy > 0 && this.by + BALL_R >= PADDLE_Y && this.by + BALL_R <= PADDLE_Y + PADDLE_H + 3 && Math.abs(this.bx - this.paddle) <= PADDLE_W / 2 + BALL_R) {
      const off = Math.max(-1, Math.min(1, (this.bx - this.paddle) / (PADDLE_W / 2)));
      const a = off * MAX_ANGLE;
      this.vx = Math.sin(a) * this.speed;
      this.vy = -Math.cos(a) * this.speed;
      this.by = PADDLE_Y - BALL_R;
      ev.push({ kind: "paddle" });
    }

    // Gem.
    const g = this.gem;
    if (Math.hypot(this.bx - g.x, this.by - g.y) <= g.r + BALL_R) {
      const points = gemPoints(this.streak);
      this.gems++;
      this.streak++;
      ev.push({ kind: "gem", gem: g, points, streak: this.streak });
      this.speed = Math.min(MAX_SPEED, this.speed + 3.2);
      const k = this.speed / Math.hypot(this.vx, this.vy);
      this.vx *= k;
      this.vy *= k;
      this.gem = this.nextGem();
    }

    // Lost.
    if (this.by - BALL_R > H) {
      this.lives--;
      this.streak = 0;
      ev.push({ kind: "lost", livesLeft: this.lives });
      if (this.lives <= 0) this.over = true;
      else this.serve();
    }
  }
}
