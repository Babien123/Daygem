import { HUES, type Hue } from "@/components/play/palette";
import { gem, glow, stamp } from "@/games/kit/arcade";
import type { Platform } from "./logic";

const TAU = Math.PI * 2;

export function mix(from: string, to: string, t: number) {
  const pa = [1, 3, 5].map((n) => parseInt(from.slice(n, n + 2), 16));
  const pb = [1, 3, 5].map((n) => parseInt(to.slice(n, n + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** What you see: units to the left of the runner's field, above it and below it, and the field's own width and height. */
export interface View {
  left: number;
  top: number;
  deep: number;
  w: number;
  h: number;
}

type Shape = "hills" | "peaks" | "mesas";
type Plant = "palm" | "crystal" | "puff" | "cactus" | "poplar";
type Air = "birds" | "aurora" | "petals" | "sparks" | "leaves";
export interface Land {
  name: string;
  /** From the top down to the horizon. */
  sky: readonly [string, string, string];
  /** Hills from the back to the front. */
  hills: readonly [string, string, string];
  /** The haze that lies between them. */
  mist: string;
  shape: Shape;
  plant: Plant;
  /** The plants on the nearest hill: in the light, in the shade, the stem. */
  leaf: readonly [string, string, string];
  /** The moon and its craters. */
  moon: readonly [string, string];
  air: Air;
  ground: Hue;
  jewel: Hue;
}

interface Plan {
  sky: readonly [Hue, Hue, string];
  hills: Hue;
  shape: Shape;
  plant: Plant;
  leaf: Hue;
  moon: readonly [string, string];
  air: Air;
  ground: Hue;
  jewel: Hue;
}
const land = (name: string, { sky: [above, middle, horizon], hills, leaf, ...rest }: Plan): Land => {
  const near = mix(hills.b, hills.mid, 0.3);
  return {
    name,
    sky: [mix(above.a, above.b, 0.35), mix(middle.a, middle.b, 0.1), horizon],
    hills: [mix(hills.a, hills.b, 0.16), mix(hills.a, hills.b, 0.58), near],
    mist: mix(hills.a, horizon, 0.45),
    leaf: [mix(near, leaf.a, 0.72), mix(near, leaf.b, 0.6), mix(near, leaf.mid, 0.5)],
    ...rest,
  };
};
/** A new land every 600 metres: its own sky, its own mountains and trees, and its own ground to run on. */
export const LANDS = [
  land("Lagoon", {
    sky: [HUES.blue, HUES.teal, "#a6f2dc"], hills: HUES.teal, shape: "hills", plant: "palm", leaf: HUES.green,
    moon: ["#fff2c8", "#ffd88c"], air: "birds", ground: HUES.green, jewel: HUES.violet,
  }),
  land("Aurora", {
    sky: [HUES.indigo, HUES.violet, "#ffb0e2"], hills: HUES.indigo, shape: "peaks", plant: "crystal", leaf: HUES.ice,
    moon: ["#eefaff", "#b4d4ff"], air: "aurora", ground: HUES.ice, jewel: HUES.pink,
  }),
  land("Dusk", {
    sky: [HUES.violet, HUES.pink, "#ffcb9c"], hills: HUES.pink, shape: "hills", plant: "puff", leaf: HUES.orchid,
    moon: ["#fff0c4", "#ffc78c"], air: "petals", ground: HUES.orchid, jewel: HUES.gold,
  }),
  land("Ember", {
    sky: [HUES.ruby, HUES.orange, "#ffe08c"], hills: HUES.ember, shape: "mesas", plant: "cactus", leaf: HUES.green,
    moon: ["#fff6d0", "#ffdf8c"], air: "sparks", ground: HUES.amber, jewel: HUES.violet,
  }),
  land("Gold", {
    sky: [HUES.orange, HUES.amber, "#fff0ae"], hills: HUES.amber, shape: "hills", plant: "poplar", leaf: HUES.ember,
    moon: ["#fffbe2", "#ffe79c"], air: "leaves", ground: HUES.teal, jewel: HUES.violet,
  }),
];
export const LAND_LEN = 6000;

const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const CLOUDS = Array.from({ length: 8 }, (_, i) => ({ x: i * 36 + hash(i) * 14, y: ((i * 37) % 100) / 100, size: 0.7 + ((i * 13) % 7) / 9 }));
const STARS = Array.from({ length: 26 }, (_, i) => ({ x: hash(i + 40), y: hash(i + 90), r: 0.25 + hash(i + 7) * 0.45 }));

/** How far above its base a hill stands at u, from -1 to 1. */
const tri = (u: number) => 1 - 4 * Math.abs(u - Math.floor(u) - 0.5);
const SHAPES: Record<Shape, (u: number) => number> = {
  hills: (u) => Math.sin(u / 34) * 0.7 + Math.sin(u / 13) * 0.3,
  peaks: (u) => tri(u / 74) * 0.62 + tri(u / 31 + 0.3) * 0.38,
  mesas: (u) => Math.max(-1, Math.min(1, Math.sin(u / 21) * 3.4 + 0.4)) * 0.6 + Math.max(-1, Math.min(1, Math.sin(u / 8.5 + 2) * 2.6)) * 0.32,
};

/** How far down the lava stands. */
const LAVA = 80.5;

type Draw = (g: CanvasRenderingContext2D) => void;
/** They stand with their foot at y = 1 and reach up to y = -1. */
const PLANTS: Record<Plant, (leaf: Land["leaf"]) => Draw> = {
  palm: ([light, shade, stem]) => (g) => {
    g.strokeStyle = stem;
    g.lineWidth = 0.13;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-0.1, 1);
    g.quadraticCurveTo(-0.12, 0.2, 0.12, -0.42);
    g.stroke();
    const frond = (color: string, turn: number, long: number, sag: number) => {
      g.save();
      g.translate(0.12, -0.44);
      g.rotate(turn);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(long * 0.5, -0.3, long, sag);
      g.quadraticCurveTo(long * 0.5, 0.06, 0, 0);
      g.fill();
      g.restore();
    };
    for (const [turn, long, sag] of [[0.5, 0.8, 0.12], [2.75, 0.82, -0.12], [1.15, 0.6, 0.06], [2.1, 0.58, -0.06]] as const) frond(shade, turn, long, sag);
    for (const [turn, long, sag] of [[-0.14, 0.88, 0.2], [3.3, 0.88, -0.2], [-0.95, 0.62, 0.12], [4.05, 0.62, -0.12]] as const) frond(light, turn, long, sag);
  },
  crystal: ([light, shade, stem]) => (g) => {
    for (const [x, top, w, lean] of [[-0.42, 0.1, 0.2, -0.16], [0.44, -0.12, 0.22, 0.18], [0, -0.9, 0.28, 0.04]] as const) {
      const face = (color: string, ...p: number[]) => {
        g.fillStyle = color;
        g.beginPath();
        for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
        g.fill();
      };
      const neck = top + w * 1.5;
      face(shade, x - w, 1.05, x - w + lean, neck, x + lean * 1.4, top, x + w + lean, neck, x + w, 1.05);
      face(light, x - w, 1.05, x - w + lean, neck, x + lean * 1.4, top, x - w * 0.1 + lean, neck + w * 0.4, x - w * 0.1, 1.05);
      face(stem, x + w * 0.6, 1.05, x + w * 0.6 + lean, neck + w * 0.1, x + w + lean, neck, x + w, 1.05);
    }
  },
  puff: ([light, shade, stem]) => (g) => {
    g.fillStyle = stem;
    g.beginPath();
    g.moveTo(-0.1, 1.02);
    g.lineTo(-0.05, 0);
    g.lineTo(0.05, 0);
    g.lineTo(0.1, 1.02);
    g.fill();
    const ball = (color: string, x: number, y: number, r: number) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    };
    ball(shade, 0.36, 0.02, 0.42);
    ball(shade, -0.34, 0.06, 0.4);
    ball(shade, 0.08, -0.36, 0.54);
    ball(light, -0.36, -0.02, 0.32);
    ball(light, 0, -0.44, 0.42);
    ball(light, 0.28, -0.06, 0.26);
  },
  cactus: ([light, shade, stem]) => (g) => {
    g.lineCap = "round";
    g.lineJoin = "round";
    const arms = (color: string, w: number, dx: number) => {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(dx, 1);
      g.lineTo(dx, -0.7);
      g.moveTo(dx, 0.36);
      g.lineTo(0.5 + dx, 0.36);
      g.lineTo(0.5 + dx, -0.22);
      g.moveTo(dx, 0.08);
      g.lineTo(-0.48 + dx, 0.08);
      g.lineTo(-0.48 + dx, -0.36);
      g.stroke();
    };
    arms(stem, 0.34, 0.03);
    arms(shade, 0.3, 0);
    arms(light, 0.12, -0.06);
  },
  poplar: ([light, shade, stem]) => (g) => {
    g.fillStyle = stem;
    g.fillRect(-0.05, 0.4, 0.1, 0.64);
    g.fillStyle = shade;
    g.beginPath();
    g.ellipse(0, -0.16, 0.42, 0.84, 0, 0, TAU);
    g.fill();
    g.fillStyle = light;
    g.beginPath();
    g.ellipse(-0.1, -0.24, 0.27, 0.68, 0, 0, TAU);
    g.fill();
  },
};

const cloud: Draw = (g) => {
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.roundRect(-1, 0, 2, 0.42, 0.21);
  g.fill();
  for (const [x, y, r] of [[-0.38, 0.03, 0.34], [0.2, -0.05, 0.46]] as const) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
};

const moon = ([light, crater]: Land["moon"]): Draw => (g) => {
  g.fillStyle = light;
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.fill();
  g.fillStyle = crater;
  g.globalAlpha = 0.55;
  for (const [x, y, r] of [[-0.42, -0.3, 0.22], [0.34, 0.24, 0.28], [-0.18, 0.5, 0.14], [0.38, -0.46, 0.12]] as const) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
};

const wrap = (n: number, span: number) => ((n % span) + span) % span;
/** What is in the air over the hills. It has no memory: where each piece is follows from the time and how far the runner has come. */
function drawAir(ctx: CanvasRenderingContext2D, kind: Air, v: View, d: number, now: number) {
  const span = v.w + v.left + 24;
  const x0 = -v.left - 12;
  const tall = v.top + v.h;
  if (kind === "birds") {
    ctx.strokeStyle = "#ffffff";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < 7; i++) {
      const row = i < 4 ? i : i - 4;
      const size = i < 4 ? 1 : 0.7;
      const x = x0 + wrap((i < 4 ? 120 : 40) + row * 6.5 - d * 0.09 - now / (i < 4 ? 210 : 280), span);
      const y = -v.top + (i < 4 ? 16 : 30) + v.top * (i < 4 ? 0.3 : 0.5) + [0, -3, 3, 5.4][row]! * size + Math.sin(now / 700 + i) * 0.8;
      const flap = Math.sin(now / 130 + i * 1.3) * 1.3;
      ctx.lineWidth = 0.75 * size;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - 2.6 * size, y - flap * size);
      ctx.quadraticCurveTo(x - 1.1 * size, y - 1.3 * size, x, y);
      ctx.quadraticCurveTo(x + 1.1 * size, y - 1.3 * size, x + 2.6 * size, y - flap * size);
      ctx.stroke();
    }
  } else if (kind === "aurora") {
    for (const [y, high, color, pace, turn] of [[6, 20, "#7dffc8", 2600, 0], [16, 16, "#8fe6ff", -3400, 2]] as const) {
      const base = y - v.top * 0.4;
      const light = ctx.createLinearGradient(0, base - high - 6, 0, base + 6);
      light.addColorStop(0, `${color}00`);
      light.addColorStop(0.8, `${color}8c`);
      light.addColorStop(1, `${color}00`);
      ctx.fillStyle = light;
      ctx.beginPath();
      const edge = (x: number) => base + Math.sin(x / 26 + now / pace + turn) * 5 + Math.sin(x / 11 - now / pace) * 1.6;
      ctx.moveTo(x0, base - high - 8);
      for (let x = x0; x <= x0 + span; x += 5) ctx.lineTo(x, edge(x) + 4);
      ctx.lineTo(x0 + span, base - high - 8);
      ctx.fill();
    }
  } else {
    const up = kind === "sparks";
    const colors = kind === "petals" ? ["#ffd9ec", "#ffb4da"] : kind === "leaves" ? ["#ff8a4e", "#ffd25a", "#f0583c"] : ["#ffeaa0", "#ffc04e"];
    for (let i = 0; i < 20; i++) {
      const slow = 0.7 + hash(i + 3) * 0.6;
      const x = x0 + wrap(hash(i) * span - d * 0.42 * slow - now / 160 + Math.sin(now / 900 + i) * 4, span);
      const y = -v.top - 6 + wrap(hash(i + 60) * tall + ((up ? -1 : 1) * now * slow) / 130, tall);
      ctx.fillStyle = colors[i % colors.length]!;
      ctx.globalAlpha = up ? 0.55 + 0.4 * Math.sin(now / 170 + i * 2) : 0.9;
      ctx.beginPath();
      if (up) ctx.arc(x, y, 0.5 + hash(i + 9) * 0.45, 0, TAU);
      else ctx.ellipse(x, y, 1.5 * slow, 0.75 * slow * (0.35 + 0.65 * Math.abs(Math.sin(now / 420 + i))), now / 800 + i, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Sky, moon, clouds and hills of one land, from `from` to `to` across the view. `d` is how far the runner has come. */
export function drawLand(ctx: CanvasRenderingContext2D, n: number, v: View, from: number, to: number, d: number, now: number) {
  const l = LANDS[n % LANDS.length]!;
  const floor = v.h + v.deep + 4;
  // Three rows of hills: the line each one swings about, and how far up and down. Under a phone's tall sky they stand higher.
  const rows = [
    { base: 34 - v.top * 0.24, tall: 13 + v.top * 0.1 },
    { base: 47 - v.top * 0.12, tall: 10 + v.top * 0.05 },
    { base: 63 - v.top * 0.03, tall: 6 },
  ] as const;
  // Every layer is painted down to where the next one has covered it for certain, and no further: painting the whole view four times
  // over is what a slow computer has no time for.
  const until = (n: number) => (n < rows.length ? rows[n]!.base + rows[n]!.tall : LAVA) + 2;
  ctx.save();
  if (from > -v.left || to < v.w) {
    ctx.beginPath();
    ctx.rect(from, -v.top - 4, to - from, v.top + floor + 4);
    ctx.clip();
  }
  const sky = ctx.createLinearGradient(0, -v.top, 0, 62);
  sky.addColorStop(0, l.sky[0]);
  sky.addColorStop(0.5, l.sky[1]);
  sky.addColorStop(1, l.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(-v.left - 4, -v.top - 4, v.w + v.left + 8, v.top + until(0) + 4);

  ctx.fillStyle = "#ffffff";
  for (const star of STARS) {
    ctx.globalAlpha = 0.3 + 0.35 * Math.sin(now / 800 + star.x * 40);
    if (ctx.globalAlpha > 0.95) continue;
    ctx.beginPath();
    ctx.arc(-v.left + star.x * (v.w + v.left), -v.top + star.y * (v.top + 30), star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (l.air === "aurora") drawAir(ctx, l.air, v, d, now);
  const moonY = 22 - v.top * 0.5;
  glow(ctx, 116, moonY, 44, "#ffffff", 0.4);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  for (const r of [18, 23.5]) {
    ctx.beginPath();
    ctx.arc(116, moonY, r, 0, TAU);
    ctx.fill();
  }
  stamp(ctx, `hopper-moon-${l.name}`, 116, moonY, 13, moon(l.moon), 1.05);

  const span = v.w + v.left + 60;
  ctx.globalAlpha = 0.42;
  for (const c of CLOUDS) {
    const x = wrap(c.x * (span / 290) - d * 0.05 * c.size - now / 900, span) - v.left - 30;
    stamp(ctx, "hopper-cloud", x, -v.top + 8 + c.y * (v.top * 0.8 + 26), 11 * c.size, cloud, 1.1);
  }
  ctx.globalAlpha = 1;

  const high = SHAPES[l.shape];
  /** One row of hills. Its points lie still in the land, so nothing flickers as it goes by. */
  const row = (color: string, n: 0 | 1 | 2, pace: number, phase: number) => {
    const { base, tall } = rows[n];
    const off = d * pace + phase;
    const at = (u: number) => base - high(u) * tall;
    const start = -v.left - 6;
    const body = ctx.createLinearGradient(0, base - tall, 0, base + 34);
    body.addColorStop(0, color);
    body.addColorStop(1, mix(color, l.mist, 0.5));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(start, until(n + 1));
    for (let u = Math.floor((off + start) / 3) * 3; u - off <= v.w + 6; u += 3) ctx.lineTo(u - off, at(u));
    ctx.lineTo(v.w + 6, until(n + 1));
    ctx.fill();
    return { off, at };
  };
  /** Trees on it, one about every `step`. */
  const grow = (hill: { off: number; at: (u: number) => number }, step: number, size: number, leaf: Land["leaf"], key: string) => {
    const draw = PLANTS[l.plant](leaf);
    for (let i = Math.floor((hill.off - v.left - size * 2) / step); i * step - hill.off < v.w + size * 2; i++) {
      if (hash(i * 3.1 + size) < 0.24) continue;
      const u = (i + hash(i + size) * 0.7) * step;
      const r = size * (0.7 + hash(i * 1.7 + 5) * 0.6);
      stamp(ctx, key, u - hill.off, hill.at(u) - r * 0.88, r, draw, 1.12);
    }
  };
  row(l.hills[0], 0, 0.05, 20);
  const middle = row(l.hills[1], 1, 0.11, 130);
  const pale = mix(l.hills[1], l.hills[2], 0.45);
  grow(middle, 9, 3.1, [pale, mix(l.hills[1], l.hills[2], 0.7), pale], `hopper-${l.name}-small`);
  grow(row(l.hills[2], 2, 0.28, 310), 17, 6.6, l.leaf, `hopper-${l.name}-tree`);
  if (l.air !== "aurora") drawAir(ctx, l.air, v, d, now);
  ctx.restore();
}

/** Lava, waiting at the bottom of the gaps, right across the view. */
export function drawLava(ctx: CanvasRenderingContext2D, d: number, v: View, now: number) {
  const floor = v.h + v.deep + 4;
  const deep = ctx.createLinearGradient(0, 80, 0, 80 + Math.max(16, floor - 80));
  deep.addColorStop(0, HUES.ember.a);
  deep.addColorStop(1, HUES.ruby.b);
  for (const [y, pace, color, rim] of [
    [LAVA, 420, HUES.orange.a, "#ffe9a8"],
    [LAVA + 3, -330, deep, "#ffc27a"],
  ] as const) {
    const foot = y === LAVA ? LAVA + 6 : floor;
    ctx.beginPath();
    ctx.moveTo(-v.left - 6, foot);
    for (let x = -v.left - 6; x <= v.w + 4; x += 4) ctx.lineTo(x, y + Math.sin((x + d) / 5.4 + now / pace) * 1.1);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.lineTo(v.w + 6, foot);
    ctx.fillStyle = color;
    ctx.fill();
  }
  // Bubbles on their way up.
  ctx.fillStyle = "#ffc27a";
  const step = 7;
  for (let i = Math.floor((d - v.left) / step); i * step < d + v.w; i++) {
    const life = (now / (1500 + hash(i) * 1500) + hash(i + 2)) % 1;
    ctx.globalAlpha = Math.min(1, (1 - life) * 3) * 0.8;
    ctx.beginPath();
    ctx.arc(i * step + hash(i + 5) * 5 - d, floor - 4 - life * (floor - 90), 0.5 + hash(i + 8) * 0.8, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Solid ground: grass that hangs over the edge, stones that show how fast it goes by, and jewels further down. */
export function drawGround(ctx: CanvasRenderingContext2D, p: Platform, d: number, v: View) {
  const l = LANDS[Math.floor(Math.max(0, p.x0 - v.w) / LAND_LEN) % LANDS.length]!;
  const g = l.ground;
  // The first one has been there for ever.
  const from = p.x0 === 0 ? -400 : p.x0;
  const x0 = from - d;
  const x1 = p.x1 - d;
  const floor = v.h + v.deep + 4;
  const first = Math.max(from, d - v.left - 12);
  const last = Math.min(p.x1, d + v.w + 12);
  const body = ctx.createLinearGradient(0, p.top, 0, p.top + 40);
  body.addColorStop(0, g.b);
  body.addColorStop(1, g.mid);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(x0, p.top, x1 - x0, floor - p.top + 6, [3, 3, 0, 0]);
  ctx.fill();
  // A darker layer further down.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, p.top, x1 - x0, floor - p.top);
  ctx.clip();
  ctx.fillStyle = g.lo;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(first - d, floor);
  for (let u = Math.floor(first / 6) * 6; u <= last + 6; u += 6) ctx.lineTo(u - d, p.top + 17 + Math.sin(u / 9) * 1.6);
  ctx.lineTo(last - d + 6, floor);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = Math.ceil((first - from) / 11); from + i * 11 < last - 6; i++) {
    const at = from + i * 11;
    if (at < from + 4 || at > p.x1 - 8) continue;
    ctx.beginPath();
    ctx.roundRect(at - d, p.top + 8.5 + hash(at) * 5.5, 3.4 + hash(at + 3) * 3, 1.9, 0.95);
    ctx.fill();
  }
  // Jewels in the earth.
  for (let i = Math.ceil((first - from) / 26); from + i * 26 < last - 5; i++) {
    const at = from + i * 26 + hash(from + i) * 12;
    const y = p.top + 19 + hash(at + 1) * 15;
    if (at < from + 5 || at > p.x1 - 5 || y > floor) continue;
    glow(ctx, at - d, y, 5.4, l.jewel.a, 0.6);
    gem(ctx, at - d, y, 2.2, l.jewel, (hash(at) - 0.5) * 1.4);
  }
  // Grass, hanging over the edge.
  ctx.fillStyle = g.a;
  ctx.beginPath();
  ctx.roundRect(x0, p.top, x1 - x0, 3.6, [3, 3, 0, 0]);
  const drop = 4.6;
  const n = Math.max(1, Math.round((p.x1 - from) / drop));
  const wide = (p.x1 - from) / n;
  for (let i = Math.max(0, Math.floor((first - from) / wide)); i < n && from + i * wide < last; i++) {
    const x = from + i * wide - d;
    ctx.moveTo(x + wide, p.top + 3.5);
    ctx.ellipse(x + wide / 2, p.top + 3.5, wide / 2, 1.3 + (i % 3) * 0.55, 0, 0, Math.PI);
  }
  ctx.fill();
  // Tufts, to see the speed by.
  ctx.beginPath();
  for (let i = Math.ceil((first - from) / 14); from + i * 14 < last - 4; i++) {
    const at = from + i * 14 + hash(i + from) * 8;
    if (at < from + 4 || at > p.x1 - 6) continue;
    const x = at - d;
    ctx.moveTo(x, p.top + 0.6);
    ctx.quadraticCurveTo(x + 0.1, p.top - 1.1, x - 0.7, p.top - 1.9);
    ctx.quadraticCurveTo(x + 0.9, p.top - 1.3, x + 1, p.top + 0.6);
    ctx.moveTo(x + 1, p.top + 0.6);
    ctx.quadraticCurveTo(x + 1.3, p.top - 0.8, x + 2.3, p.top - 1.4);
    ctx.quadraticCurveTo(x + 2.2, p.top - 0.2, x + 2, p.top + 0.6);
  }
  ctx.fill();
  ctx.fillStyle = `rgb(${g.tint})`;
  ctx.beginPath();
  ctx.roundRect(x0 + 0.6, p.top, x1 - x0 - 1.2, 1.1, 0.55);
  ctx.fill();
}
