/*
 * Shared bits for the canvas arcade games: crisp canvases, particle bursts,
 * screen shake and floating score text. Everything runs in world units; the
 * game sets the transform.
 */

/** Keep a canvas's backing store matched to its CSS size (capped at 2x). Returns a cleanup. */
export function fitCanvas(canvas: HTMLCanvasElement, onResize?: () => void): () => void {
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    onResize?.();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  return () => ro.disconnect();
}

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
  gravity: number;
  shape: 0 | 1 | 2;
  rot: number;
  spin: number;
}

/** Sparks, shards and dust. */
export class Particles {
  list: P[] = [];
  burst(x: number, y: number, n: number, color: string | string[], o: { speed?: number; size?: number; gravity?: number; decay?: number; shape?: 0 | 1 | 2; up?: number } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (o.speed ?? 40) * (0.35 + Math.random() * 0.9);
      this.list.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (o.up ?? 0),
        life: 1,
        decay: (o.decay ?? 1.6) * (0.7 + Math.random() * 0.6),
        size: (o.size ?? 1) * (0.6 + Math.random() * 0.8),
        color: Array.isArray(color) ? color[i % color.length]! : color,
        gravity: o.gravity ?? 0,
        shape: o.shape ?? 0,
        rot: Math.random() * 6,
        spin: (Math.random() - 0.5) * 12,
      });
    }
  }
  /** A ring of sparks flying outward evenly (for big moments). */
  ring(x: number, y: number, n: number, color: string, speed = 60, size = 1) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.list.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 1, decay: 1.4, size, color, gravity: 0, shape: 0, rot: 0, spin: 0 });
    }
  }
  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]!;
      p.life -= dt * p.decay;
      if (p.life <= 0) {
        this.list.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 1 - Math.min(1, dt * 1.2);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
  }
  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      ctx.fillStyle = p.color;
      const s = p.size * (0.4 + p.life * 0.6);
      if (p.shape === 1) {
        // shard
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.4);
        ctx.lineTo(s * 0.8, 0);
        ctx.lineTo(0, s * 1.4);
        ctx.lineTo(-s * 0.8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 2) {
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  get count() {
    return this.list.length;
  }
}

/** Trauma-style screen shake. add() 0..1; offset() gives the jitter for this frame. */
export class Shake {
  t = 0;
  add(amount: number) {
    this.t = Math.min(1, this.t + amount);
  }
  offset(dt: number, scale = 3): [number, number] {
    this.t = Math.max(0, this.t - dt * 2.2);
    const k = this.t * this.t * scale;
    return [(Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k];
  }
}

interface F {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
  size: number;
}

/** Floating "+50" text drawn on the canvas. */
export class Floaters {
  list: F[] = [];
  add(x: number, y: number, text: string, color = "#ffffff", size = 6) {
    this.list.push({ x, y, text, life: 1, color, size });
  }
  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i]!;
      f.life -= dt * 1.25;
      f.y -= dt * 14;
      if (f.life <= 0) this.list.splice(i, 1);
    }
  }
  draw(ctx: CanvasRenderingContext2D, font = "800 {s}px Bricolage Grotesque, system-ui, sans-serif") {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of this.list) {
      const pop = f.life > 0.85 ? 1 + (f.life - 0.85) * 3 : 1;
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = font.replace("{s}", String(f.size * pop));
      ctx.lineWidth = f.size * 0.25;
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

/** Gem palette shared by the arcade games. */
export const GEM_COLORS = ["#a497ff", "#5fd0b0", "#f08fb8", "#f3cf6a", "#72b0f5", "#ef8a6b"] as const;

/** Draw a faceted gem (a diamond with a highlight) centred at x, y. */
export function drawGem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.85, -r * 0.25);
  ctx.lineTo(r * 0.55, r * 0.8);
  ctx.lineTo(-r * 0.55, r * 0.8);
  ctx.lineTo(-r * 0.85, -r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.85, -r * 0.25);
  ctx.lineTo(0, -r * 0.05);
  ctx.lineTo(-r * 0.85, -r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.05);
  ctx.lineTo(r * 0.55, r * 0.8);
  ctx.lineTo(-r * 0.55, r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
