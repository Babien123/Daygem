import { HUES, type Hue } from "@/components/play/palette";
import { orb, paste } from "@/games/kit/arcade";
import { H, ORB_Y, SPACING, W } from "./logic";

/*
 * What the light climbs past. Where it starts the sun is setting among pink clouds, with balloons between them. After ten gates it comes up
 * out of the clouds to the moon, after twenty to the stars and after thirty to the planets, and there it stays for as long as you last.
 *
 * Everything hangs at a height of its own and falls past slower than the gates, the further off the slower. Only the great clouds at the
 * sides of a computer's screen are nearer than the gates and fall faster: the gates reach out of them. None of it comes in over the part
 * you fly in but what lies behind it, and that keeps close to the colour of the sky.
 *
 * Every piece is painted once, for the size of the screen, and laid on whole pixels.
 */

type Draw = (g: CanvasRenderingContext2D) => void;
/** From the underside of a cloud to its top. */
type Tones = readonly [string, string, string, string];

const TAU = Math.PI * 2;
/** How far the light has climbed when the tenth gate is behind it, and from there on for every ten more. */
const FIRST = ORB_Y + 23 + 9 * SPACING;
const TEN = 10 * SPACING;

/** The great clouds of each sky, and how many of the stars are out. */
const LANDS: readonly { near: Tones; stars: number }[] = [
  { near: ["#d8468c", "#fb7fa9", "#ff9fb4", "#ffc0b9"], stars: 0 },
  { near: ["#a03cbc", "#cb63da", "#df86e6", "#f0abef"], stars: 0.55 },
  { near: ["#5a30cf", "#7d50ef", "#9673fd", "#b498ff"], stars: 1 },
  { near: ["#3d3fd2", "#5b69f0", "#7b8dfd", "#9fb0ff"], stars: 1 },
];
/** How many skies there are. The ground colours of each are in Drift.module.css. */
export const SKIES = LANDS.length;
const landAt = (climbed: number) => Math.max(0, Math.min(SKIES - 1, 1 + Math.floor((climbed - FIRST) / TEN)));

/** The same scatter every time, from 0 to 1. */
const roll = (n: number) => {
  const v = Math.sin(n * 91.73 + 4.1) * 47453.5;
  return v - Math.floor(v);
};

/** A great cloud, `w` x `h` around 0, 0: a heap of round puffs in flat tones, the lightest on top. */
const heap = (w: number, h: number, seed: number, [under, body, light, top]: Tones): Draw => (g) => {
  const puffs: [x: number, y: number, r: number][] = [];
  for (const [y, span, r, n] of [
    [-0.2, 0.52, 0.26, 3],
    [0.04, 0.84, 0.28, 4],
    [0.2, 1, 0.22, 6],
  ] as const)
    for (let i = 0; i < n; i++) {
      const at = seed * 40 + puffs.length;
      const size = r * h * (0.82 + roll(at) * 0.36);
      puffs.push([(i / (n - 1) - 0.5) * (span * w - 2 * r * h) + (roll(at + 0.3) - 0.5) * 0.12 * w * (1 - span * 0.8), (y + (roll(at + 0.6) - 0.5) * 0.08) * h, size]);
    }
  const lay = (color: string, dx: number, dy: number, grow: number, some = puffs) => {
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y, r] of some) {
      g.moveTo(x + dx * r + r * grow, y + dy * r);
      g.arc(x + dx * r, y + dy * r, r * grow, 0, TAU);
    }
    g.fill();
  };
  lay(under, 0, 0.14, 1);
  lay(body, 0, 0, 0.96);
  lay(light, -0.08, -0.14, 0.76);
  lay(top, -0.16, -0.26, 0.5, puffs.slice(0, 7));
};

/** Domes on a flat foot: where each one stands from -1 to 1, and how big it is. */
const DOMES = [
  [[-0.44, 0.62], [0.14, 1], [0.6, 0.56]],
  [[-0.56, 0.5], [-0.1, 0.86], [0.42, 0.7]],
  [[-0.3, 0.94], [0.36, 0.64]],
] as const;
/** A cloud far off, `w` x `h` around 0, 0. You see the sky through it, so it fits every one of them. */
const mist = (w: number, h: number, form: number, alpha: number): Draw => (g) => {
  const foot = h * 0.4;
  for (const [grow, dx, dy, a] of [[1, 0, 0, alpha], [0.7, -0.08, -0.13, alpha * 0.7]] as const) {
    g.fillStyle = `rgba(255,226,240,${a})`;
    g.beginPath();
    if (grow === 1) g.roundRect(-w / 2, h / 2 - foot, w, foot, foot / 2);
    for (const [x, size] of DOMES[form]!) {
      const r = size * h * 0.5;
      const [cx, cy] = [(x * w) / 2 + dx * r, h / 2 - Math.max(r, foot * 0.55 + r * 0.3) + dy * r];
      g.moveTo(cx + r * grow, cy);
      g.arc(cx, cy, r * grow, 0, TAU);
    }
    g.fill();
  }
};

const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};

/** The sun on its way down. Neither it nor the moon is gold: that is what your own light is known by. Radius 1. */
const sun: Draw = (g) => {
  for (const [r, alpha] of [[1.62, 0.14], [1.3, 0.2]] as const) {
    g.globalAlpha = alpha;
    disc(g, 0, 0, r, "#ffd3b4");
  }
  g.globalAlpha = 1;
  const l = g.createLinearGradient(0, -1, 0, 1);
  l.addColorStop(0, "#ffb583");
  l.addColorStop(1, "#ff5878");
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.fill();
};

/** A balloon with stripes, 1 from its middle to its top. */
const balloon = ([skin, stripe, dark]: readonly [string, string, string]): Draw => (g) => {
  g.scale(1 / 50, 1 / 50);
  g.translate(0, -22);
  g.strokeStyle = "#8a1c5c";
  g.lineWidth = 2;
  g.stroke(new Path2D("M-14 58L-8 82M14 58L8 82"));
  for (const [d, color, alpha] of [
    ["M0 -50A44 44 0 0 1 44 -6C44 26 20 42 14 60H-14C-20 42 -44 26 -44 -6A44 44 0 0 1 0 -50Z", skin, 1],
    ["M0 -50C26 -50 30 -26 30 -6C30 26 14 42 10 60H-10C-14 42 -30 26 -30 -6C-30 -26 -26 -50 0 -50Z", stripe, 1],
    ["M0 -50C10 -50 12 -26 12 -6C12 26 5 42 4 60H-4C-5 42 -12 26 -12 -6C-12 -26 -10 -50 0 -50Z", skin, 1],
    ["M44 -6C44 26 20 42 14 60H4C22 40 34 24 34 -6C34 -26 24 -42 6 -49.6A44 44 0 0 1 44 -6Z", dark, 0.55],
  ] as const) {
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.fill(new Path2D(d));
  }
  g.globalAlpha = 1;
  for (const [h, color] of [[16, "#a8480e"], [6, "#ffb84a"]] as const) {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(-11, 81, 22, h, 3);
    g.fill();
  }
};

/** Three birds. */
const birds: Draw = (g) => {
  g.strokeStyle = "#ffe3ee";
  g.lineWidth = 0.075;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const [x, y, s] of [[-0.5, 0.1, 0.42], [0.2, -0.3, 0.5], [0.62, 0.34, 0.34]] as const) {
    g.beginPath();
    g.moveTo(x - s, y - s * 0.34);
    g.quadraticCurveTo(x - s * 0.4, y - s * 0.52, x, y);
    g.quadraticCurveTo(x + s * 0.4, y - s * 0.52, x + s, y - s * 0.34);
    g.stroke();
  }
};

/** The full moon with its craters. Radius 1. */
const moon: Draw = (g) => {
  for (const [r, alpha] of [[1.6, 0.12], [1.28, 0.16]] as const) {
    g.globalAlpha = alpha;
    disc(g, 0, 0, r, "#eadcff");
  }
  g.globalAlpha = 1;
  disc(g, 0, 0, 1, "#eee4ff");
  g.save();
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.clip();
  g.globalAlpha = 0.5;
  disc(g, 0.42, 0.4, 1, "#b08cf5");
  disc(g, -0.12, -0.12, 1, "#eee4ff");
  g.globalAlpha = 0.75;
  for (const [x, y, r] of [[-0.42, -0.34, 0.2], [0.3, 0.2, 0.27], [-0.2, 0.46, 0.14], [0.36, -0.46, 0.12], [-0.62, 0.16, 0.1]] as const) disc(g, x, y, r, "#bfa2f7");
  g.restore();
};

/** A planet in bands, with a ring round it if it has one. Radius 1. */
const planet = (hue: Hue, bands: string, ring?: string): Draw => (g) => {
  const loop = (from: number, to: number) => {
    if (!ring) return;
    g.save();
    g.rotate(-0.34);
    g.strokeStyle = ring;
    g.lineWidth = 0.2;
    g.beginPath();
    g.ellipse(0, 0, 1.72, 0.44, 0, from, to);
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.6)";
    g.lineWidth = 0.05;
    g.beginPath();
    g.ellipse(0, -0.02, 1.64, 0.4, 0, from, to);
    g.stroke();
    g.restore();
  };
  loop(Math.PI, TAU);
  orb(g, 0, 0, 1, hue);
  g.save();
  g.beginPath();
  g.arc(0, 0, 0.985, 0, TAU);
  g.clip();
  g.rotate(-0.34);
  g.fillStyle = bands;
  g.globalAlpha = 0.42;
  for (const [y, h] of [[-0.62, 0.16], [-0.24, 0.24], [0.26, 0.14], [0.56, 0.2]] as const) {
    g.beginPath();
    g.ellipse(0, y, 1.2, h * 0.5, 0, 0, TAU);
    g.fill();
  }
  g.restore();
  loop(0, Math.PI);
};

/** A comet on its way down to the left. Its head is at 0, 0. */
const comet: Draw = (g) => {
  g.rotate(-0.62);
  for (const [w, alpha, color] of [[0.34, 0.3, "#ffb8e6"], [0.17, 0.75, "#fff0c8"]] as const) {
    const l = g.createLinearGradient(0, 0, 1.6, 0);
    l.addColorStop(0, color);
    l.addColorStop(1, `${color}00`);
    g.fillStyle = l;
    g.globalAlpha = alpha;
    g.beginPath();
    g.moveTo(0, -w);
    g.lineTo(1.6, 0);
    g.lineTo(0, w);
    g.arc(0, 0, w, Math.PI / 2, Math.PI * 1.5);
    g.fill();
  }
  g.globalAlpha = 1;
  disc(g, 0, 0, 0.13, "#ffffff");
};

/** A satellite with its two wings. */
const satellite: Draw = (g) => {
  g.rotate(0.5);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.fillStyle = "#d9ccff";
    g.fillRect(0.2, -0.04, 0.2, 0.08);
    g.fillStyle = "#2f8df0";
    g.beginPath();
    g.roundRect(0.36, -0.24, 0.62, 0.48, 0.05);
    g.fill();
    g.fillStyle = "#8fd4ff";
    for (const x of [0.4, 0.6, 0.8]) for (const y of [-0.2, 0.02]) g.fillRect(x, y, 0.15, 0.17);
    g.restore();
  }
  g.fillStyle = "#ff8fc6";
  g.beginPath();
  g.roundRect(-0.2, -0.3, 0.4, 0.6, 0.1);
  g.fill();
  g.fillStyle = "#ffd3ea";
  g.beginPath();
  g.roundRect(-0.14, -0.25, 0.1, 0.5, 0.05);
  g.fill();
  disc(g, 0, -0.42, 0.15, "#f6ecff");
  disc(g, 0, -0.42, 0.06, "#8f5af0");
};

interface Sight {
  name: string;
  /** How far the light has climbed when it comes in at the top. Below 0 it is there from the start. */
  at: number;
  /** Which side, and how far out on it, from the part you fly in to the edge of the screen. */
  side: -1 | 1;
  out: number;
  size: number;
  /** How far it reaches from its middle, in sizes. */
  reach: number;
  pace: number;
  draw: Draw;
}
const PINKS = ["#8f56f0", "#ffc04a", "#4a1fae"] as const;
const SIGHTS: readonly Sight[] = [
  { name: "sun", at: -1340, side: -1, out: 0.56, size: 23, reach: 1.7, pace: 0.1, draw: sun },
  { name: "balloon-a", at: -210, side: 1, out: 0.42, size: 14, reach: 1.7, pace: 0.36, draw: balloon(PINKS) },
  { name: "balloon-b", at: 60, side: -1, out: 0.3, size: 10, reach: 1.7, pace: 0.3, draw: balloon(["#ff5d7d", "#ffe0a6", "#9c1238"]) },
  { name: "birds", at: 190, side: 1, out: 0.6, size: 9, reach: 1.2, pace: 0.32, draw: birds },
  { name: "balloon-c", at: 340, side: 1, out: 0.24, size: 11, reach: 1.7, pace: 0.34, draw: balloon(["#22b8c4", "#fff0c2", "#0a6a80"]) },
  { name: "moon", at: 540, side: 1, out: 0.5, size: 19, reach: 1.65, pace: 0.15, draw: moon },
  { name: "comet", at: 760, side: -1, out: 0.35, size: 20, reach: 1.7, pace: 0.3, draw: comet },
  { name: "saturn", at: 960, side: -1, out: 0.55, size: 17, reach: 1.95, pace: 0.16, draw: planet(HUES.ice, "#d6f4ff", "#ff9ad0") },
  { name: "satellite", at: 1130, side: 1, out: 0.4, size: 13, reach: 1.1, pace: 0.34, draw: satellite },
  { name: "lime", at: 1290, side: 1, out: 0.62, size: 9, reach: 1.1, pace: 0.2, draw: planet(HUES.lime, "#f0ffc4") },
  { name: "rose", at: 1440, side: -1, out: 0.5, size: 24, reach: 1.1, pace: 0.14, draw: planet(HUES.pink, "#ffd3ea") },
  { name: "teal", at: 1600, side: 1, out: 0.36, size: 13, reach: 1.95, pace: 0.2, draw: planet(HUES.teal, "#c9fff6", "#fff0d0") },
];
/** From here on the last four come round again. */
const AGAIN = { from: 8, every: 860 };

/** Everything at one distance that is in view: its number, how far down it has come and the sky it belongs to, which is the one it came in under. */
function each(climbed: number, pace: number, every: number, reach: number, put: (i: number, y: number, land: number) => void) {
  const far = climbed * pace;
  for (let i = Math.ceil((far - H - reach) / every); i * every <= far + reach; i++) put(i, far - i * every, landAt((i * every - reach) / pace));
}

export class Sky {
  private art = new Map<string, HTMLCanvasElement>();
  private scale = 0;

  /** Paints a piece the first time it is seen, and lays it around x, y. */
  private lay(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, w: number, h: number, draw: Draw) {
    let c = this.art.get(key);
    if (!c) {
      c = document.createElement("canvas");
      c.width = Math.ceil(w * this.scale);
      c.height = Math.ceil(h * this.scale);
      const g = c.getContext("2d")!;
      g.scale(this.scale, this.scale);
      g.translate(w / 2, h / 2);
      draw(g);
      this.art.set(key, c);
    }
    paste(ctx, c, x - w / 2, y - h / 2);
  }

  /** Behind the gates. `side` is how much of the sky shows on either side of the part you fly in. */
  back(ctx: CanvasRenderingContext2D, scale: number, side: number, climbed: number) {
    if (scale !== this.scale) this.art.clear();
    this.scale = scale;
    const wide = W + side * 2;

    // Stars, all in one go.
    ctx.fillStyle = "rgba(255,240,250,0.85)";
    ctx.beginPath();
    const row = Math.ceil(wide / 34);
    each(climbed, 0.1, 9, 3, (i, y, land) => {
      for (let n = 0; n < row; n++) {
        const at = i * 31 + n;
        if (roll(at) > LANDS[land]!.stars) continue;
        const x = ((n + roll(at + 0.5)) / row) * wide - side;
        const down = y + roll(at + 0.7) * 9;
        const r = 0.32 + roll(at + 0.2) ** 2 * 0.5;
        if (roll(at + 0.9) < 0.86) {
          ctx.moveTo(x + r, down);
          ctx.arc(x, down, r, 0, TAU);
        } else {
          // One in seven has four points.
          const tip = (q: number) => [x + Math.sin((q * Math.PI) / 2) * r * 3.6, down - Math.cos((q * Math.PI) / 2) * r * 3.6] as const;
          ctx.moveTo(...tip(0));
          for (let q = 1; q <= 4; q++) ctx.quadraticCurveTo(x, down, ...tip(q));
        }
      }
    });
    ctx.fill();

    const clouds = (pace: number, every: number, apart: number, w: number, h: number, alpha: number) =>
      each(climbed, pace, every, h, (i, y) => {
        const cols = Math.ceil(wide / apart);
        for (let n = 0; n < cols; n++) {
          const at = i * 23 + n + w;
          const form = Math.floor(roll(at) * DOMES.length);
          this.lay(ctx, `mist-${w}-${form}`, ((n + 0.1 + roll(at + 0.4) * 0.8) / cols) * wide - side, y - roll(at + 0.8) * every * 0.5, w, h, mist(w - 1, h - 1, form, alpha));
        }
      });
    clouds(0.2, 34, 120, 27, 10, 0.13);

    // On a phone there is only the part you fly in, so there they hang behind it, smaller and paler: further off, and nothing to steer clear of.
    const phone = side < 24;
    const show = (s: Sight, at: number) => {
      const y = (climbed - at) * s.pace - s.reach * s.size;
      const size = phone ? s.size * 0.56 : s.size;
      const box = size * s.reach * 2;
      if (y < -box || y > H + box) return;
      const x = phone ? W / 2 + s.side * (20 + s.out * 26) : W / 2 + s.side * (W / 2 + 12 + s.out * (side - 12));
      this.lay(ctx, s.name, x, y, box, box, (g) => {
        g.scale(size, size);
        s.draw(g);
      });
    };
    ctx.globalAlpha = phone ? 0.84 : 1;
    for (const s of SIGHTS) show(s, s.at);
    const rounds = Math.floor((climbed - SIGHTS[AGAIN.from]!.at) / AGAIN.every);
    for (let r = Math.max(1, rounds - 1); r <= rounds; r++) for (const s of SIGHTS.slice(AGAIN.from)) show(s, s.at + r * AGAIN.every);
    ctx.globalAlpha = 1;

    clouds(0.42, 52, 140, 52, 20, 0.17);
  }

  /** In front of the gates, outside the part you fly in. */
  front(ctx: CanvasRenderingContext2D, side: number, climbed: number) {
    if (side < 14) return;
    const cols = Math.ceil(side / 130);
    each(climbed, 1.22, 46, 38, (i, y, land) => {
      for (const edge of [-1, 1] as const)
        for (let n = 0; n < cols; n++) {
          const at = i * 41 + n * 7 + edge;
          // Left and right take turns, and now and then there is a gap.
          if ((i + n + (edge > 0 ? 1 : 0)) % 2 === 0 || roll(at) < 0.12) continue;
          const form = Math.floor(roll(at + 0.2) * 3);
          const out = 66 + n * 120 + roll(at + 0.6) * Math.max(10, Math.min(110, side - 76));
          this.lay(ctx, `near-${land}-${form}`, W / 2 + edge * (W / 2 + out), y, 112, 74, heap(104, 62, form + 8, LANDS[land]!.near));
        }
    });
  }
}
