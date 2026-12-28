import type { Hue } from "@/components/play/palette";

/*
 * Shared bits for the canvas arcade games: crisp canvases, particle bursts, screen shake, floating score text,
 * and the pieces themselves (orb, gem, slab, spikes, glow) in the look of the covers: a bright hue, lit from
 * above, thick underneath. Everything runs in world units; the game sets the transform.
 *
 * Colours come from HUES in components/play/palette.ts, the same families as everything around the canvas.
 * Light is stamped from a picture made once (glow), never shadowBlur: that is far too slow on a school computer.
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

/** For a canvas that reaches past its field on both sides (.wide in ArcadeField): pixels per unit, and how many units it shows on either side. */
export function wideView(canvas: HTMLCanvasElement, w: number, h: number): { scale: number; side: number } {
  const scale = canvas.height / h;
  return { scale, side: Math.max(0, (canvas.width / scale - w) / 2) };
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
    ctx.globalAlpha = 1;
    for (const p of this.list) {
      // They go by getting smaller. Half see-through they would only look dirty.
      ctx.fillStyle = p.color;
      const s = p.size * (0.2 + p.life * 0.8) * Math.min(1, p.life * 3);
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

/** Points that fly up on the canvas: a dark edge all round, in with a hop, out by shrinking. The same as in kit/Juice. */
export class Floaters {
  list: F[] = [];
  /** `top` is where the picture ends above: nothing flies out over that edge, it stops there and stays readable. */
  constructor(private top = -Infinity) {}
  add(x: number, y: number, text: string, color = "#ffffff", size = 6) {
    // One that still hangs where this one comes makes way: two on top of each other can't be read.
    for (const f of this.list)
      if (Math.abs(f.x - x) < 0.28 * (size * text.length + f.size * f.text.length) && Math.abs(f.y - y) < 0.6 * (size + f.size)) f.life = Math.min(f.life, 0.1);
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
    ctx.globalAlpha = 1;
    for (const f of this.list) {
      const age = 1 - f.life;
      const scale = age < 0.1 ? 0.3 + age * 9 : age < 0.2 ? 1.2 - (age - 0.1) * 2 : Math.min(1, f.life / 0.16);
      ctx.save();
      ctx.translate(f.x, Math.max(f.y, this.top + f.size * 0.85));
      ctx.scale(scale, scale);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = font.replace("{s}", String(f.size));
      ctx.lineJoin = "round";
      ctx.lineWidth = f.size * 0.26;
      ctx.strokeStyle = "#33106e";
      // Twice, the first a little lower: the edge is thicker below.
      ctx.strokeText(f.text, 0, f.size * 0.07);
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }
}

/** Gem palette shared by the arcade games. */
export const GEM_COLORS = ["#b48cff", "#3fe6b4", "#ff7cc0", "#ffcf3e", "#5fb2ff", "#ff8a4e"] as const;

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

/* ---------- pieces ---------- */

const stamps = new Map<string, HTMLCanvasElement>();
/**
 * Draws something once into a small picture and stamps that from then on. `draw` works in units of r around 0, 0
 * and may reach `pad` out. Give every look its own key.
 */
export function stamp(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, r: number, draw: (g: CanvasRenderingContext2D) => void, pad = 1.3, rot = 0) {
  const m = ctx.getTransform();
  const scale = Math.hypot(m.a, m.b) || 1;
  // Sizes in steps, so a piece that pulses doesn't make a new picture every frame.
  const px = Math.min(640, Math.max(16, Math.ceil((r * pad * 2 * scale) / 16) * 16));
  const id = `${key}/${px}`;
  let c = stamps.get(id);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = px;
    const g = c.getContext("2d")!;
    g.translate(px / 2, px / 2);
    g.scale(px / (2 * pad), px / (2 * pad));
    draw(g);
    if (stamps.size > 240) stamps.clear();
    stamps.set(id, c);
  }
  const d = r * pad;
  if (!rot) return ctx.drawImage(c, x - d, y - d, d * 2, d * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(c, -d, -d, d * 2, d * 2);
  ctx.restore();
}

/**
 * Puts down a big picture that was painted at the canvas' own scale, with its corner at x, y in the field's units. It lands on whole
 * pixels: between them every pixel of it would be mixed anew each frame, which took a slow computer half its frames.
 */
export function paste(ctx: CanvasRenderingContext2D, art: HTMLCanvasElement, x: number, y: number) {
  const at = ctx.getTransform();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, Math.round(at.a * x + at.e), Math.round(at.d * y + at.f));
  ctx.restore();
}

/** A soft round light. r is where it has faded to nothing. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  light(ctx, `glow${color}`, x, y, r, alpha, [[0, color], [0.35, `${color}99`], [1, `${color}00`]]);
}

/**
 * The same round something golden, on a blue or violet board. Gold that fades straight into those goes grey half way, so this light goes out
 * the way a sunset does, by coral and rose.
 */
export function sunglow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  light(ctx, `sun${color}`, x, y, r, alpha, [[0, color], [0.28, `${color}f2`], [0.42, "#ff8a5cc0"], [0.6, "#ff5f9e60"], [1, "#ff5f9e00"]]);
}

function light(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, r: number, alpha: number, stops: readonly (readonly [number, string])[]) {
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * alpha;
  const draw = (g: CanvasRenderingContext2D) => {
    const l = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, color] of stops) l.addColorStop(at, color);
    g.fillStyle = l;
    g.fillRect(-1, -1, 2, 2);
  };
  stamp(ctx, key, x, y, r, draw, 1);
  ctx.globalAlpha = before;
}

/** A glossy ball. */
export function orb(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hue: Hue, rot = 0) {
  stamp(
    ctx,
    `orb${hue.a}`,
    x,
    y,
    r,
    (g) => {
      const l = g.createRadialGradient(-0.32, -0.42, 0.05, 0, 0, 1.05);
      l.addColorStop(0, "#ffffff");
      l.addColorStop(0.2, `rgb(${hue.tint})`);
      l.addColorStop(0.55, hue.a);
      l.addColorStop(1, hue.b);
      g.fillStyle = l;
      g.beginPath();
      g.arc(0, 0, 1, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = hue.lo;
      g.globalAlpha = 0.35;
      g.lineWidth = 0.12;
      g.beginPath();
      g.arc(0, 0, 0.94, 0.25, Math.PI - 0.25);
      g.stroke();
      g.globalAlpha = 0.95;
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.ellipse(-0.34, -0.46, 0.2, 0.12, -0.6, 0, Math.PI * 2);
      g.fill();
    },
    1.08,
    rot,
  );
}

/** A cut gem with lit facets. */
export function gem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hue: Hue, rot = 0) {
  stamp(
    ctx,
    `gem${hue.a}`,
    x,
    y,
    r,
    (g) => {
      const face = (color: string, ...p: number[]) => {
        g.fillStyle = color;
        g.beginPath();
        for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
        g.closePath();
        g.fill();
      };
      const t = `rgb(${hue.tint})`;
      // crown, then the three long facets below it
      face(hue.a, -0.62, -0.78, 0.62, -0.78, 1, -0.2, -1, -0.2);
      face(t, -0.62, -0.78, -0.3, -0.2, -1, -0.2);
      face("#ffffff", -0.62, -0.78, 0, -0.78, -0.3, -0.2);
      face(t, 0, -0.78, 0.62, -0.78, 0.3, -0.2);
      face(hue.a, -1, -0.2, -0.3, -0.2, 0, 1);
      face(t, -0.3, -0.2, 0.3, -0.2, 0, 1);
      face(hue.b, 0.3, -0.2, 1, -0.2, 0, 1);
      g.strokeStyle = hue.lo;
      g.globalAlpha = 0.4;
      g.lineWidth = 0.06;
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(-0.62, -0.78);
      g.lineTo(0.62, -0.78);
      g.lineTo(1, -0.2);
      g.lineTo(0, 1);
      g.lineTo(-1, -0.2);
      g.closePath();
      g.stroke();
    },
    1.1,
    rot,
  );
}

/** A thick block with a lit lip, like the tiles and buttons around it. h includes the lower edge. */
export function slab(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, hue: Hue, edge = Math.min(h * 0.22, 1.6)) {
  const box = (dy: number, hh: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y + dy, w, hh, Math.min(r, w / 2, hh / 2));
    ctx.fill();
  };
  ctx.fillStyle = hue.lo;
  box(edge, h - edge);
  ctx.fillStyle = `rgb(${hue.tint})`;
  box(0, h - edge);
  const lip = Math.min(0.45, h * 0.09);
  const l = ctx.createLinearGradient(0, y, 0, y + h - edge);
  l.addColorStop(0, hue.a);
  l.addColorStop(1, hue.b);
  ctx.fillStyle = l;
  box(lip, h - edge - lip);
}

/** A ball of spikes: what to stay away from. */
export function spikes(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hue: Hue, rot = 0, n = 8) {
  stamp(
    ctx,
    `spikes${n}${hue.a}`,
    x,
    y,
    r,
    (g) => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * Math.PI * 2);
        g.fillStyle = hue.b;
        g.beginPath();
        g.moveTo(-0.3, -0.5);
        g.lineTo(0, -1);
        g.lineTo(0.3, -0.5);
        g.fill();
        g.fillStyle = `rgb(${hue.tint})`;
        g.beginPath();
        g.moveTo(-0.3, -0.5);
        g.lineTo(0, -1);
        g.lineTo(0, -0.5);
        g.fill();
        g.restore();
      }
      const l = g.createRadialGradient(-0.2, -0.28, 0.04, 0, 0, 0.66);
      l.addColorStop(0, `rgb(${hue.tint})`);
      l.addColorStop(0.4, hue.a);
      l.addColorStop(1, hue.b);
      g.fillStyle = l;
      g.beginPath();
      g.arc(0, 0, 0.62, 0, Math.PI * 2);
      g.fill();
    },
    1.05,
    rot,
  );
}
