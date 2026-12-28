"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, glow, orb, Particles, Shake, stamp } from "@/games/kit/arcade";
import { runLoop, toWorld } from "@/games/kit/arcade-loop";
import { Canopy, plant } from "@/games/kit/Canopy";
import k from "@/games/kit/Stage.module.css";
import { Tail } from "@/games/kit/tail";
import type { GameViewProps } from "@/platform/types";
import { BALL_R, createCourse, CUP_R, H, holePoints, HOLES, inRect, MAX_PULL, MAX_STROKES, type Pt, PuttSim, type Rect, type Seg, spinnerSeg, W, type Hole } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Putt.module.css";

const TAU = Math.PI * 2;
const { pink: PINK, gold: GOLD } = HUES;
/** The frame round the green reaches this far in: where the ball bounces. */
const FRAME = 2.8;
/** The park round the course in the autumn. Only a computer has room for it. */
const PARK = plant(77, 7, 4);
const AUTUMN = [["#b8480a", "#ec7a1a", "#ffb04a"], ["#b06a08", "#e29c1a", "#ffd25a"], ["#a52c1c", "#dc5432", "#ff9672"], ["#5d8a1e", "#8fb62e", "#cfe36c"]] as const;

const verdict = (strokes: number, par: number) => {
  if (strokes === 1) return "Hole in one!";
  const d = strokes - par;
  if (strokes > MAX_STROKES) return "Picked up";
  return d <= -2 ? "Eagle!" : d === -1 ? "Birdie!" : d === 0 ? "Par" : d === 1 ? "Bogey" : `+${d}`;
};

const wood = (g: CanvasRenderingContext2D) => {
  const l = g.createLinearGradient(0, 0, W, H);
  l.addColorStop(0, "#ffdc9c");
  l.addColorStop(0.5, "#eea751");
  l.addColorStop(1, "#d4822e");
  return l;
};

/** Scattered, but the same every time. */
const spread = (i: number, salt: number) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const gap = (p: Pt, o: Pt) => Math.hypot(p.x - o.x, p.y - o.y);
const toSeg = (p: Pt, w: Seg) => {
  const dx = w.b.x - w.a.x;
  const dy = w.b.y - w.a.y;
  const t = Math.max(0, Math.min(1, ((p.x - w.a.x) * dx + (p.y - w.a.y) * dy) / (dx * dx + dy * dy || 1)));
  return gap(p, { x: w.a.x + dx * t, y: w.a.y + dy * t });
};
const grown = (r: Rect, by: number): Rect => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 });
/** Open grass, where a daisy can stand without looking like part of the hole. */
const openGrass = (p: Pt, h: Hole) =>
  gap(p, h.cup) > 10 &&
  gap(p, h.tee) > 11 &&
  h.bumpers.every((b) => gap(p, b) > b.r + 4) &&
  (!h.spinner || gap(p, h.spinner) > 19) &&
  ![...h.sand, ...h.water].some((r) => inRect(p, grown(r, 3))) &&
  h.walls.every((w) => toSeg(p, w) > 5);

/** A hole before anything on it moves: grass, sand, water, cup and wood. Painted once, in field units. */
function paintCourse(g: CanvasRenderingContext2D, h: Hole) {
  const box = (r: Rect, rad: number) => {
    g.beginPath();
    g.roundRect(r.x, r.y, r.w, r.h, rad);
  };
  const turf = g.createLinearGradient(0, 0, W, H);
  turf.addColorStop(0, "#62e88c");
  turf.addColorStop(0.5, "#2fc673");
  turf.addColorStop(1, "#17a062");
  g.fillStyle = turf;
  g.fillRect(0, 0, W, H);
  // Mown both ways.
  g.fillStyle = "rgba(240,255,200,0.1)";
  for (let y = 0; y < H; y += 20) g.fillRect(0, y, W, 10);
  g.fillStyle = "rgba(240,255,200,0.07)";
  for (let x = 0; x < W; x += 20) g.fillRect(x, 0, 10, H);
  const sun = g.createRadialGradient(40, 44, 0, 40, 44, 74);
  sun.addColorStop(0, "rgba(226,255,150,0.42)");
  sun.addColorStop(1, "rgba(226,255,150,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);
  // The frame's shade on the grass.
  for (const [x1, y1, dark] of [
    [0, 9, 0.42],
    [7, 0, 0.26],
  ] as const) {
    const l = g.createLinearGradient(x1 ? FRAME : 0, y1 ? FRAME : 0, x1, y1);
    l.addColorStop(0, `rgba(2,104,62,${dark})`);
    l.addColorStop(1, "rgba(2,104,62,0)");
    g.fillStyle = l;
    g.fillRect(0, 0, x1 || W, y1 || H);
  }
  g.lineCap = g.lineJoin = "round";
  for (let i = 0; i < 40; i++) {
    const p = { x: 6 + spread(i, 1) * 88, y: 8 + spread(i, 2) * 125 };
    if (!openGrass(p, h)) continue;
    if (i % 3) {
      g.strokeStyle = "rgba(196,255,178,0.6)";
      g.lineWidth = 0.4;
      g.beginPath();
      for (const lean of [-0.9, 0.1, 1]) {
        g.moveTo(p.x + lean * 0.3, p.y);
        g.lineTo(p.x + lean, p.y - 1.9 + Math.abs(lean) * 0.6);
      }
      g.stroke();
      continue;
    }
    g.fillStyle = "#ffffff";
    g.beginPath();
    for (let n = 0; n < 6; n++) {
      const at = (n / 6) * TAU;
      g.moveTo(p.x + Math.cos(at) * 0.75 + 0.42, p.y + Math.sin(at) * 0.75);
      g.arc(p.x + Math.cos(at) * 0.75, p.y + Math.sin(at) * 0.75, 0.42, 0, TAU);
    }
    g.fill();
    g.fillStyle = GOLD.a;
    g.beginPath();
    g.arc(p.x, p.y, 0.5, 0, TAU);
    g.fill();
  }

  for (const r of h.sand) {
    g.fillStyle = "#a6f7ae";
    box({ ...r, y: r.y + 0.7 }, 5);
    g.fill();
    g.fillStyle = "#dfa04a";
    box(r, 5);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = "#ffe7ab";
    box({ ...r, y: r.y + 1.3 }, 5);
    g.fill();
    // Grains, not lines: raked sand looks like the wood of the frame.
    for (let i = 0; i < (r.w * r.h) / 2.2; i++) {
      g.fillStyle = ["#e9b45c", "#fffbe8", "#f4cb80"][i % 3]!;
      g.beginPath();
      g.arc(r.x + spread(i, 7) * r.w, r.y + 1.5 + spread(i, 8) * r.h, 0.2 + spread(i, 9) * 0.24, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  for (const r of h.water) {
    g.fillStyle = "#c8ffc4";
    box(grown(r, 0.6), 5.6);
    g.fill();
    g.fillStyle = "#0f74cf";
    box(r, 5);
    g.fill();
    g.save();
    g.clip();
    const deep = g.createLinearGradient(r.x, r.y, r.x + r.w * 0.4, r.y + r.h);
    deep.addColorStop(0, "#5fdcff");
    deep.addColorStop(1, "#2490ee");
    g.fillStyle = deep;
    box({ ...r, y: r.y + 1.6 }, 5);
    g.fill();
    g.restore();
    // Water lilies in the corners.
    for (const [x, y, size] of r.w > 30 ? ([[r.x + 6, r.y + r.h - 6, 2.9], [r.x + r.w - 7, r.y + 8, 2.3]] as const) : []) {
      g.fillStyle = "rgba(10,96,190,0.5)";
      g.beginPath();
      g.arc(x + 0.3, y + 0.7, size, 0, TAU);
      g.fill();
      g.fillStyle = "#4fdc86";
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, size, 0.5, TAU - 0.1);
      g.fill();
      for (let n = 0; n < 5; n++) {
        const at = (n / 5) * TAU - 0.3;
        g.fillStyle = n % 2 ? "#ffd3ea" : "#ffffff";
        g.beginPath();
        g.ellipse(x + Math.cos(at) * size * 0.34, y + Math.sin(at) * size * 0.34, size * 0.34, size * 0.2, at, 0, TAU);
        g.fill();
      }
      g.fillStyle = GOLD.a;
      g.beginPath();
      g.arc(x, y, size * 0.2, 0, TAU);
      g.fill();
    }
  }

  // Tee.
  g.fillStyle = "rgba(255,255,255,0.24)";
  box({ x: h.tee.x - 7, y: h.tee.y - 5, w: 14, h: 10 }, 2.4);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.75)";
  g.lineWidth = 0.55;
  g.stroke();
  for (const side of [-1, 1]) orb(g, h.tee.x + side * 9.4, h.tee.y, 1.2, PINK);

  // Cup.
  g.fillStyle = "#d6ffd2";
  g.beginPath();
  g.arc(h.cup.x, h.cup.y, CUP_R + 0.8, 0, TAU);
  g.fill();
  const hollow = g.createLinearGradient(0, h.cup.y - CUP_R, 0, h.cup.y + CUP_R);
  hollow.addColorStop(0, "#03583a");
  hollow.addColorStop(1, "#1a9a62");
  g.fillStyle = hollow;
  g.beginPath();
  g.arc(h.cup.x, h.cup.y, CUP_R, 0, TAU);
  g.fill();

  // Rails across the green: a shadow, a side, a top and the light along it.
  const rails = new Path2D();
  for (const w of h.walls) {
    rails.moveTo(w.a.x, w.a.y);
    rails.lineTo(w.b.x, w.b.y);
  }
  for (const [dx, dy, color, wide] of [
    [0.6, 3, "rgba(2,96,56,0.38)", 2.6],
    [0, 1.3, "#9a5019", 2.1],
    [0, 0, wood(g), 2.1],
    [0, -0.5, "#fff1cc", 0.5],
  ] as const) {
    g.save();
    g.translate(dx, dy);
    g.strokeStyle = color;
    g.lineWidth = wide;
    g.stroke(rails);
    g.restore();
  }
  // The frame.
  const inner = { x: FRAME, y: FRAME, w: W - FRAME * 2, h: H - FRAME * 2 };
  g.fillStyle = "#9a5019";
  g.beginPath();
  g.rect(-1, -1, W + 2, H + 2);
  g.roundRect(inner.x, inner.y + 1.2, inner.w, inner.h - 1.2, 1.9);
  g.fill("evenodd");
  g.fillStyle = wood(g);
  g.beginPath();
  g.rect(-1, -1, W + 2, H + 2);
  g.roundRect(inner.x, inner.y, inner.w, inner.h, 1.9);
  g.fill("evenodd");
  g.strokeStyle = "rgba(255,244,214,0.85)";
  g.lineWidth = 0.4;
  g.stroke();
}

function golfBall(g: CanvasRenderingContext2D) {
  const l = g.createRadialGradient(-0.35, -0.45, 0.05, 0, 0, 1.08);
  l.addColorStop(0, "#ffffff");
  l.addColorStop(0.6, "#f3f5ff");
  l.addColorStop(1, "#a9b6ea");
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.fill();
  g.fillStyle = "rgba(126,140,206,0.55)";
  for (const [x, y] of [[0.2, 0.1], [0.55, -0.2], [-0.15, 0.5], [0.42, 0.5], [-0.5, 0.15], [0.1, -0.35]] as const) {
    g.beginPath();
    g.arc(x, y, 0.1, 0, TAU);
    g.fill();
  }
}

/** A pinball bumper seen from above. */
function bumper(g: CanvasRenderingContext2D) {
  const disc = (r: number, fill: string | CanvasGradient, y = 0) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(0, y, r, 0, TAU);
    g.fill();
  };
  disc(1, PINK.lo, 0.24);
  disc(1, "#ffffff");
  const rim = g.createLinearGradient(0, -0.9, 0, 0.9);
  rim.addColorStop(0, PINK.a);
  rim.addColorStop(1, PINK.b);
  disc(0.86, rim);
  disc(0.6, "#fff4d0");
  const cap = g.createRadialGradient(-0.2, -0.24, 0.02, 0, 0, 0.56);
  cap.addColorStop(0, "#fff6c8");
  cap.addColorStop(0.5, GOLD.a);
  cap.addColorStop(1, HUES.orange.a);
  disc(0.5, cap);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.beginPath();
  g.ellipse(-0.42, -0.58, 0.2, 0.09, -0.6, 0, TAU);
  g.fill();
}

export function PuttGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<PuttSim | null>(null);
  const aimRef = useRef<{ x0: number; y0: number; x: number; y: number } | null>(null);
  const [hole, setHole] = useState(0);
  const [strokes, setStrokes] = useState(0);
  const [moving, setMoving] = useState(false);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<{ strokes: number; par: number }[]>([]);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const [over, setOver] = useState(false);
  const [aimed, setAimed] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new PuttSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters(0);
    const shake = new Shake();
    const tail = new Tail(260);
    /** The hole as painted, and a picture of the one before while the next slides in. */
    const course = document.createElement("canvas");
    const before = document.createElement("canvas");
    let paintedFor = -1;
    let sinkAt = 0;
    let slide = 0;
    let lift = 0;
    let ripple: { x: number; y: number; at: number } | null = null;
    const hits = new Map<number, number>();
    const stopFit = fitCanvas(canvas, () => (paintedFor = -1));

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "wall") {
          sfx.place();
          shake.add(Math.min(0.4, e.speed / 300));
          fx.burst(sim.ball.x, sim.ball.y, 6, ["#ffe2a6", "#ffffff"], { speed: 26, size: 0.7 });
        } else if (e.kind === "bumper") {
          sfx.pop();
          fx.ring(e.x, e.y, 16, "#ffe0f0", 44, 0.8);
          hits.set(sim.current.bumpers.findIndex((b) => b.x === e.x && b.y === e.y), now);
          shake.add(0.25);
        } else if (e.kind === "water") {
          sfx.wrong();
          ripple = { x: e.x, y: e.y, at: now };
          fx.burst(e.x, e.y, 22, ["#ffffff", "#bdf1ff", "#6cd6ff"], { speed: 34, size: 0.9, gravity: 90, up: 34 });
          floats.add(e.x, e.y - 6, "Splash +1", "#ffffff", 6.4);
          tail.clear();
        } else if (e.kind === "lip") {
          sfx.near();
          floats.add(sim.ball.x, sim.ball.y - 6, "Lipped out", "#ffd84d", 6);
        } else if (e.kind === "sink" || e.kind === "pickup") {
          const h = sim.course[e.hole]!;
          sinkAt = now;
          tail.clear();
          if (e.kind === "sink") {
            const ace = e.strokes === 1;
            fx.ring(h.cup.x, h.cup.y, 30, ace ? "#ffe06a" : "#ffffff", 54, 1.1);
            if (ace) fx.ring(h.cup.x, h.cup.y, 30, "#ffffff", 34, 1);
            fx.burst(h.cup.x, h.cup.y, ace ? 60 : 26, ["#ffe06a", "#ffffff", PINK.a, "#8ef0ff"], { speed: 74, size: 1.4, shape: 2, gravity: 60, up: 34 });
            if (ace) {
              sfx.solved();
              shake.add(0.5);
            } else sfx.correct(Math.max(0, 4 - e.strokes));
          } else sfx.timeUp();
          setBanner({ k: now, text: verdict(e.kind === "sink" ? e.strokes : MAX_STROKES + 1, h.par), sub: e.points ? `+${e.points}` : "No points" });
          setResults(sim.results.map((r) => ({ strokes: r.strokes, par: r.par })));
          setScore(sim.score);
        }
      }
      if (sim.sinking && now - sinkAt > 1700) {
        const evs = sim.nextHole();
        if (evs.some((e) => e.kind === "over")) setOver(true);
        else {
          // The canvas still shows the hole just played: keep that picture to slide away.
          before.width = canvas.width;
          before.height = canvas.height;
          before.getContext("2d")!.drawImage(canvas, 0, 0);
          slide = 1;
          hits.clear();
          ripple = null;
        }
      }
      setStrokes(sim.strokes);
      setMoving(sim.moving || !!sim.sinking);
      setHole(sim.hole);
      canvas.dataset.ball = `${sim.ball.x.toFixed(1)},${sim.ball.y.toFixed(1)}`;
      canvas.dataset.cup = `${sim.current.cup.x.toFixed(1)},${sim.current.cup.y.toFixed(1)}`;
      canvas.dataset.moving = sim.moving || !!sim.sinking ? "1" : "0";

      const h = sim.current;
      const scale = canvas.width / W;
      if (paintedFor !== sim.hole) {
        course.width = canvas.width;
        course.height = canvas.height;
        const g = course.getContext("2d")!;
        g.setTransform(scale, 0, 0, scale, 0, 0);
        paintCourse(g, h);
        paintedFor = sim.hole;
      }
      slide = Math.max(0, slide - dt * 1.7);
      const along = canvas.width * slide * slide * (3 - 2 * slide);
      const [jx, jy] = shake.offset(dt, 1.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (slide > 0) ctx.drawImage(before, along - canvas.width, 0);
      ctx.drawImage(course, along + jx * scale, jy * scale);
      ctx.setTransform(scale, 0, 0, scale, along + jx * scale, jy * scale);

      // Small waves drifting over the water.
      for (const r of h.water) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(r.x + 0.5, r.y + 1.8, r.w - 1, r.h - 2.4, 4.5);
        ctx.clip();
        ctx.strokeStyle = "rgba(236,252,255,0.72)";
        ctx.lineWidth = 0.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let y = r.y + 5, i = 0; y < r.y + r.h; y += 5.2, i++) {
          const wide = r.w + 14;
          for (let n = 0; n < (r.w > 30 ? 2 : 1); n++) {
            const x = r.x - 9 + ((now / (150 + (i % 3) * 60) + i * 17 + (n * wide) / 2) % wide);
            const up = 0.9 + Math.sin(now / 420 + i) * 0.3;
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + 2, y - up, x + 4, y);
            ctx.quadraticCurveTo(x + 6, y + up, x + 8, y);
          }
        }
        ctx.stroke();
        ctx.restore();
      }
      if (ripple) {
        const run = (now - ripple.at) / 900;
        if (run > 1) ripple = null;
        else {
          ctx.strokeStyle = `rgba(255,255,255,${1 - run})`;
          ctx.lineWidth = 0.8;
          for (const m of [1, 0.55]) {
            ctx.beginPath();
            ctx.ellipse(ripple.x, ripple.y, 2 + run * 12 * m, (2 + run * 12 * m) * 0.8, 0, 0, TAU);
            ctx.stroke();
          }
        }
      }

      h.bumpers.forEach((b, i) => {
        const since = (now - (hits.get(i) ?? -1e4)) / 1000;
        const kick = since < 0.4 ? Math.exp(-since * 9) * Math.cos(since * 26) : 0;
        ctx.fillStyle = "rgba(2,96,56,0.4)";
        ctx.beginPath();
        ctx.ellipse(b.x + 0.5, b.y + b.r * 0.62, b.r * 1.06, b.r * 0.82, 0, 0, TAU);
        ctx.fill();
        if (since < 0.4) glow(ctx, b.x, b.y, b.r * 3.4, "#fff0b0", 1 - since / 0.4);
        stamp(ctx, "putt-bumper", b.x, b.y, b.r * (1 + kick * 0.24), bumper, 1.3);
      });

      if (h.spinner) {
        const bar = spinnerSeg(h.spinner, sim.t);
        const turn = Math.atan2(bar.b.y - bar.a.y, bar.b.x - bar.a.x);
        const half = h.spinner.len / 2;
        for (const [dx, dy, color] of [
          [0.8, 3, "rgba(2,96,56,0.38)"],
          [0, 1.2, PINK.lo],
          [0, 0, ""],
        ] as const) {
          ctx.save();
          ctx.translate(h.spinner.x + dx, h.spinner.y + dy);
          ctx.rotate(turn);
          ctx.beginPath();
          ctx.roundRect(-half - 0.8, -1.15, h.spinner.len + 1.6, 2.3, 1.15);
          ctx.fillStyle = color || PINK.a;
          ctx.fill();
          if (!color) {
            // Striped like a stick of rock.
            ctx.clip();
            ctx.fillStyle = "#ffffff";
            for (let x = -half - 2; x < half + 2; x += 5) {
              ctx.beginPath();
              ctx.moveTo(x, 1.2);
              ctx.lineTo(x + 1.6, -1.2);
              ctx.lineTo(x + 4, -1.2);
              ctx.lineTo(x + 2.4, 1.2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
        orb(ctx, h.spinner.x, h.spinner.y, 2.7, GOLD);
      }

      // The flag, pulled up out of the way while the ball is close.
      const close = sim.sinking > 0 || gap(sim.ball, h.cup) < 11;
      lift += ((close ? 1 : 0) - lift) * Math.min(1, dt * 9);
      const fx0 = h.cup.x;
      const fy0 = h.cup.y - lift * 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = ctx.fillStyle = "rgba(2,96,56,0.34)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(h.cup.x + 2.4, h.cup.y + 1.4);
      ctx.lineTo(h.cup.x + 10, h.cup.y + 5.8);
      ctx.stroke();
      const sway = (n: number) => Math.sin(now / 240 - n * 1.15) * 0.36 * n;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(fx0, fy0);
      ctx.lineTo(fx0, fy0 - 15.4);
      ctx.stroke();
      const cloth = ctx.createLinearGradient(fx0, 0, fx0 + 11, 0);
      cloth.addColorStop(0, "#ffa9d0");
      cloth.addColorStop(0.45, "#ff4f93");
      cloth.addColorStop(1, "#d62878");
      ctx.fillStyle = cloth;
      ctx.beginPath();
      ctx.moveTo(fx0, fy0 - 15.4);
      ctx.bezierCurveTo(fx0 + 3, fy0 - 16.2 + sway(1), fx0 + 6, fy0 - 13.4 + sway(2), fx0 + 11, fy0 - 14 + sway(3));
      ctx.lineTo(fx0 + 8.6, fy0 - 11.2 + sway(2.6));
      ctx.lineTo(fx0 + 10.6, fy0 - 8.3 + sway(3));
      ctx.bezierCurveTo(fx0 + 6, fy0 - 7.8 + sway(2), fx0 + 3, fy0 - 10.4 + sway(1), fx0, fy0 - 9.4);
      ctx.fill();
      ctx.fillStyle = "#ffe27a";
      ctx.beginPath();
      ctx.arc(fx0, fy0 - 15.8, 0.95, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;

      const { x: bx, y: by } = sim.ball;
      if (sim.moving) tail.push(bx, by, now);
      else tail.clear();
      tail.draw(ctx, "#ffffff", BALL_R * 0.95, 0.42);
      const aim = aimRef.current;
      const ready = !sim.moving && !sim.sinking && !sim.over && slide <= 0;
      const dx = aim ? aim.x0 - aim.x : 0;
      const dy = aim ? aim.y0 - aim.y : 0;
      const len = Math.hypot(dx, dy);
      const power = Math.min(1, len / MAX_PULL);
      const heat = power < 0.5 ? GOLD : power < 0.85 ? HUES.orange : HUES.ruby;
      const ux = dx / (len || 1);
      const uy = dy / (len || 1);
      if (ready && aim && len > 1.5) {
        // The band you pull, back from the ball.
        const hx = bx - ux * (3.6 + power * 9.6);
        const hy = by - uy * (3.6 + power * 9.6);
        ctx.fillStyle = heat.a;
        ctx.beginPath();
        ctx.moveTo(bx - uy * 1.7, by + ux * 1.7);
        ctx.lineTo(hx - uy * 0.6, hy + ux * 0.6);
        ctx.lineTo(hx + uy * 0.6, hy - ux * 0.6);
        ctx.lineTo(bx + uy * 1.7, by - ux * 1.7);
        ctx.fill();
        orb(ctx, hx, hy, 2, heat);
        // Where it goes: dots running ahead, further the harder you pull.
        const reach = 10 + power * 40;
        ctx.fillStyle = "#ffffff";
        for (let d = 5.5 + ((now / 45) % 4); d < reach; d += 4) {
          const left = 1 - d / (reach + 4);
          ctx.globalAlpha = Math.min(1, left * 2);
          ctx.beginPath();
          ctx.arc(bx + ux * d, by + uy * d, 0.55 + left * 0.75, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(bx, by, BALL_R + 2.3, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = heat.a;
        ctx.beginPath();
        ctx.arc(bx, by, BALL_R + 2.3, -Math.PI / 2, -Math.PI / 2 + power * TAU);
        ctx.stroke();
      } else if (ready) {
        const beat = (now / 1300) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${(1 - beat) * 0.85})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(bx, by, BALL_R + 0.6 + beat * 4.6, 0, TAU);
        ctx.stroke();
      }
      const drop = sim.sinking && sim.results[sim.hole]!.strokes <= MAX_STROKES ? Math.min(1, (now - sinkAt) / 220) : 0;
      if (drop < 1) {
        ctx.fillStyle = "rgba(2,84,50,0.42)";
        ctx.beginPath();
        ctx.ellipse(bx + 0.6, by + 1.3, BALL_R * (1 - drop * 0.6), BALL_R * 0.8 * (1 - drop * 0.6), 0, 0, TAU);
        ctx.fill();
        stamp(ctx, "putt-ball", bx, by + drop * 0.9, BALL_R * 1.06 * (1 - drop * 0.55), golfBall, 1.1);
      }
      if (sim.sinking && drop) glow(ctx, h.cup.x, h.cup.y, 13 * (1 - Math.min(1, (now - sinkAt) / 900)) + 0.01, "#fff6c0", 1);

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [seed]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      onFinish({
        score: sim.score,
        rounds: sim.results.map((r) => ({ points: r.points, quality: r.points / 300 })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const toField = (e: React.PointerEvent) => toWorld(e, fieldRef.current!, W, H);
  const course = useMemo(() => createCourse(seed), [seed]);
  const cur = course[hole]!;
  return (
    <div className={`${a.game} ${s.game}`}>
      <GameHud round={Math.min(HOLES, hole + 1)} label="Hole" prompt={over ? "Course done" : `${cur.name} · par ${cur.par}`} score={score} />
      <div className={s.holes} aria-label="Scorecard">
        {Array.from({ length: HOLES }, (_, i) => {
          const r = results[i];
          const state = r ? (r.strokes === 1 ? "ace" : r.strokes < r.par ? "good" : r.strokes === r.par ? "ok" : "bad") : i === hole ? "now" : "todo";
          return (
            <span key={i} className={`num ${s.hole}`} data-state={state} title={r ? `${r.strokes} strokes, ${holePoints(r.strokes)} points` : undefined}>
              {r ? (r.strokes > MAX_STROKES ? "–" : r.strokes) : i + 1}
            </span>
          );
        })}
      </div>
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          const sm = simRef.current;
          if (!sm || sm.moving || sm.sinking || sm.over) return;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          const p = toField(e);
          aimRef.current = { x0: p.x, y0: p.y, x: p.x, y: p.y };
        }}
        onPointerMove={(e) => {
          const aim = aimRef.current;
          if (!aim) return;
          const p = toField(e);
          aim.x = p.x;
          aim.y = p.y;
        }}
        onPointerUp={() => {
          const aim = aimRef.current;
          aimRef.current = null;
          const sm = simRef.current;
          if (!aim || !sm) return;
          if (sm.shoot(aim.x0 - aim.x, aim.y0 - aim.y)) {
            sfx.hit(Math.min(5, Math.floor(Math.hypot(aim.x0 - aim.x, aim.y0 - aim.y) / 7)));
            setAimed(true);
          }
        }}
        onPointerCancel={() => (aimRef.current = null)}
      >
        <div className={`${k.stage} ${a.field} ${a.world} ${s.park}`}>
          <div className={`${a.inner} ${s.wood}`}>
            <Canopy wood={PARK} tones={AUTUMN} shade="#9a4708" speck="#fff0c8" />
          </div>
          <div ref={fieldRef} className={`${a.inner} ${s.green}`}>
            <canvas ref={canvasRef} className={a.canvas} data-testid="putt-field" aria-label="Putt. Pull back from anywhere and let go to putt." />
          </div>
          {banner && (
            <div key={banner.k} className={a.banner}>
              <b>{banner.text}</b>
              <small>{banner.sub}</small>
            </div>
          )}
          {!aimed && <span className={`${a.tapHint} ${s.tip}`}>Press, pull back, let go</span>}
        </div>
      </div>
      <p className={k.hint} aria-live="polite">
        {aimed && !over ? (
          <b className={s.stroke}>
            Stroke {Math.min(MAX_STROKES, strokes + (moving ? 0 : 1))} · par {cur.par}
          </b>
        ) : (
          "Pull back like a slingshot. Longer pull, harder putt."
        )}
      </p>
    </div>
  );
}
