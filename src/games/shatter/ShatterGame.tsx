"use client";

import { useEffect, useRef, useState } from "react";
import { HUES, type Hue } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, glow, Particles, Shake, stamp, wideView } from "@/games/kit/arcade";
import { hurtFlash, runLoop, toWorld } from "@/games/kit/arcade-loop";
import { bunch, flanks, type Spire, Spires } from "@/games/kit/Spires";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { H, LIVES, ShatterSim, W, type Thing } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Shatter.module.css";

const TAU = Math.PI * 2;
const GOLD = HUES.gold;
const GEMS: readonly Hue[] = [HUES.violet, HUES.teal, HUES.pink, HUES.lime, HUES.ice, HUES.orange];
const hueOf = (t: Thing) => (t.kind === "gold" ? GOLD : GEMS[t.color % GEMS.length]!);

/** Four cuts, as corners round 0, 0: the octagon of the cover, a long step cut, a shield and a kite. */
const CUTS: readonly (readonly (readonly [number, number])[])[] = [
  Array.from({ length: 8 }, (_, i) => [Math.cos(((i + 0.5) / 8) * TAU), Math.sin(((i + 0.5) / 8) * TAU)] as const),
  [[-0.5, -0.98], [0.5, -0.98], [0.78, -0.68], [0.78, 0.68], [0.5, 0.98], [-0.5, 0.98], [-0.78, 0.68], [-0.78, -0.68]],
  [[-0.6, -0.86], [0.6, -0.86], [0.96, -0.34], [0.5, 0.5], [0, 1], [-0.5, 0.5], [-0.96, -0.34]],
  [[0, -1], [0.62, -0.62], [0.84, 0], [0.62, 0.62], [0, 1], [-0.62, 0.62], [-0.84, 0], [-0.62, -0.62]],
];

/** A cut stone seen from above: facets round a flat face, lit from the upper left. */
const stone = (cut: number, hue: Hue) => (g: CanvasRenderingContext2D) => {
  const out = CUTS[cut]!;
  const n = out.length;
  const inner = out.map(([x, y]) => [x * 0.56, y * 0.56] as const);
  const path = (pts: readonly (readonly [number, number])[]) => {
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(x, y);
    g.closePath();
  };
  g.lineJoin = "round";
  g.strokeStyle = hue.lo;
  g.lineWidth = 0.14;
  path(out);
  g.stroke();
  for (let i = 0; i < n; i++) {
    const p = out[i]!;
    const q = out[(i + 1) % n]!;
    const lit = Math.cos(Math.atan2(p[1] + q[1], p[0] + q[0]) + Math.PI * 0.72);
    g.fillStyle = lit > 0.78 ? "#ffffff" : lit > 0.25 ? `rgb(${hue.tint})` : lit > -0.45 ? hue.a : hue.b;
    path([p, q, inner[(i + 1) % n]!, inner[i]!]);
    g.fill();
  }
  const face = g.createLinearGradient(-0.4, -0.5, 0.4, 0.5);
  face.addColorStop(0, `rgb(${hue.tint})`);
  face.addColorStop(0.45, hue.a);
  face.addColorStop(1, hue.b);
  g.fillStyle = face;
  path(inner);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.65)";
  g.lineWidth = 0.05;
  g.stroke();
  g.save();
  g.clip();
  g.fillStyle = "rgba(255,255,255,0.6)";
  path([[-0.5, -0.1], [-0.02, -0.7], [0.16, -0.7], [-0.5, 0.14]]);
  g.fill();
  g.restore();
};
const cutOf = (t: Thing) => (t.kind === "gold" ? 0 : t.id % CUTS.length);
const drawStone = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cut: number, hue: Hue, rot: number) => stamp(ctx, `stone${cut}${hue.a}`, x, y, r, stone(cut, hue), 1.15, rot);

function bomb(g: CanvasRenderingContext2D) {
  g.lineCap = "round";
  // cap and fuse
  g.fillStyle = "#ff5a48";
  g.beginPath();
  g.roundRect(-0.3, -1.16, 0.6, 0.34, 0.1);
  g.fill();
  g.strokeStyle = "#ffe6c0";
  g.lineWidth = 0.15;
  g.beginPath();
  g.moveTo(0.04, -1.14);
  g.quadraticCurveTo(0.12, -1.5, 0.52, -1.42);
  g.stroke();
  // ball, ringed in red
  const l = g.createRadialGradient(-0.34, -0.4, 0.05, 0, 0, 1);
  l.addColorStop(0, "#a9a4ff");
  l.addColorStop(0.4, "#5f56ea");
  l.addColorStop(1, "#33289f");
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 0.94, 0, TAU);
  g.fill();
  g.strokeStyle = "#ff4d3f";
  g.lineWidth = 0.17;
  g.stroke();
  g.strokeStyle = "#ff9a80";
  g.lineWidth = 0.21;
  g.beginPath();
  g.moveTo(-0.27, -0.13);
  g.lineTo(0.27, 0.41);
  g.moveTo(0.27, -0.13);
  g.lineTo(-0.27, 0.41);
  g.stroke();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.ellipse(-0.4, -0.5, 0.2, 0.11, -0.7, 0, TAU);
  g.fill();
}

/** Crystals behind the gems, and a nearer row in front of them. On a computer the mine goes on to both sides, higher and higher. */
const FAR: readonly Spire[] = [...bunch(31, 17, 4.6), ...bunch(7, 46, 7.4, 0.05), ...bunch(71, 19, 4.6), ...bunch(95, 52, 7.8, -0.05), ...flanks(41, 13, 25, (out) => 46 + out * 0.34)];
const NEAR: readonly Spire[] = [
  ...[...bunch(-1, 25, 5.4, 0.06), ...bunch(21, 13, 4.2), ...bunch(45, 7, 3.8), ...bunch(64, 6, 3.6), ...bunch(82, 13, 4.2), ...bunch(102, 28, 5.8, -0.06)],
  ...flanks(7, 24, 27, (out) => 24 + out * 0.2),
];
/** Amethyst that the miners have not found yet, here and there on the way out to the sides. */
const AMETHYST: readonly Spire[] = flanks(29, 38, 48, (out) => 48 + out * 0.24, 0.07);
/** And some from the roof. */
const ROOF: readonly Spire[] = [
  ...[...bunch(5, 21, 4.8, 0.05), ...bunch(27, 9, 3.4), ...bunch(74, 10, 3.6), ...bunch(97, 25, 5.2, -0.05)],
  ...flanks(23, 26, 34, (out) => 18 + out * 0.24),
];
/** The wall behind it all is cut ruby: flat faces, each a shade lighter or darker than its neighbours. All faces of one shade are one path. */
const SHADES = ["rgba(104, 6, 48, 0.24)", "rgba(104, 6, 48, 0.12)", "rgba(255, 138, 170, 0.08)", "rgba(255, 138, 170, 0.17)"] as const;
const WALL: readonly string[] = (() => {
  let x = 77;
  const roll = () => (x = (x * 16807) % 2147483647) / 2147483647;
  const [step, cols, rows] = [25, 19, 7];
  const at = Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) => {
    const [c, r] = [i % (cols + 1), Math.floor(i / (cols + 1))];
    return `${Math.round((c - cols / 2) * step + 50 + (roll() - 0.5) * step * 0.8)} ${Math.round((r - 0.5) * step + (roll() - 0.5) * step * 0.8)}`;
  });
  const paths = SHADES.map(() => "");
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * (cols + 1) + c;
      const [p, q, u, v] = [at[i], at[i + 1], at[i + cols + 1], at[i + cols + 2]];
      for (const face of (r + c) % 2 ? [[p, q, u], [q, v, u]] : [[p, q, v], [p, v, u]]) {
        // Low down, where the light comes from, none is in the shade: that would turn the orange brown.
        const shade = r < 4 ? Math.floor(roll() * 4) : 2 + Math.floor(roll() * 3);
        if (shade < 4) paths[shade] += `M${face.join("L")}Z`;
      }
    }
  return paths;
})();

interface Half {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  cut: number;
  side: 1 | -1;
  r: number;
  shape: number;
  hue: Hue;
}

export function ShatterGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** The mine from edge to edge, and the part of it the gems fly in. */
  const worldRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<ShatterSim | null>(null);
  const inputRef = useRef<{ segs: [number, number, number, number][]; up: boolean; trail: { x: number; y: number; t: number }[] }>({ segs: [], up: false, trail: [] });
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [sliced, setSliced] = useState(0);
  const [over, setOver] = useState(false);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const [started, setStarted] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new ShatterSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters(0);
    const shake = new Shake();
    const halves: Half[] = [];
    /** The flash along a cut, and the light that shoots up where something is thrown. */
    let cuts: { x: number; y: number; angle: number; long: number; at: number }[] = [];
    let jets: { x: number; at: number }[] = [];
    let blast: { x: number; y: number; at: number } | null = null;
    const stopFit = fitCanvas(canvas);

    const handle = (evs: ReturnType<ShatterSim["step"]>, now: number) => {
      for (const e of evs) {
        if (e.kind === "slice") {
          const o = e.thing;
          const hue = hueOf(o);
          for (const side of [1, -1] as const) {
            const nx = -Math.sin(e.angle) * side;
            const ny = Math.cos(e.angle) * side;
            halves.push({ x: o.x + nx, y: o.y + ny, vx: o.vx * 0.5 + nx * 24, vy: Math.min(o.vy, 0) * 0.4 + ny * 24, rot: o.rot, spin: side * 4, cut: e.angle - o.rot, side, r: o.r, shape: cutOf(o), hue });
          }
          cuts.push({ x: o.x, y: o.y, angle: e.angle, long: o.r * 3.4, at: now });
          const gold = o.kind === "gold";
          fx.burst(o.x, o.y, gold ? 30 : 16, [hue.a, "#ffffff", `rgb(${hue.tint})`], { speed: 62, shape: 1, gravity: 80, size: 1.5 });
          floats.add(Math.max(12, Math.min(W - 12, o.x)), Math.max(12, o.y - 7), `+${e.points}`, gold ? "#ffd84d" : "#ffffff", gold ? 9 : 7);
          if (gold) {
            fx.ring(o.x, o.y, 22, "#ffe06a", 56, 1.1);
            sfx.sparkle();
          } else sfx.hit(sim.sliced % 6);
          shake.add(0.08);
        } else if (e.kind === "combo") {
          // Four or more get the big banner instead.
          if (e.n < 4) floats.add(Math.max(33, Math.min(W - 33, e.x)), Math.max(14, e.y - 17), `${e.n}× combo +${e.bonus}`, "#ffd84d", 8);
          fx.ring(e.x, e.y, 28, "#ffffff", 56, 1.1);
          sfx.correct(Math.min(5, e.n - 2));
          // The numbers make way for the banner.
          if (e.n >= 4) for (const f of floats.list) f.life = Math.min(f.life, 0.45);
          if (e.n >= 4) setBanner({ k: performance.now(), text: e.n >= 5 ? "Shattered!" : "Combo!", sub: `${e.n} gems, +${e.bonus}` });
        } else if (e.kind === "bomb") {
          const o = e.thing;
          fx.burst(o.x, o.y, 46, ["#ff6a3c", "#ffd35c", "#ffffff", "#8f88ff"], { speed: 96, gravity: 40, size: 1.8 });
          fx.ring(o.x, o.y, 34, "#ffd35c", 80, 1.4);
          shake.add(1);
          blast = { x: o.x, y: o.y, at: now };
          sfx.thud();
          hurtFlash(worldRef.current);
          setLives(sim.lives);
        } else if (e.kind === "drop") {
          const o = e.thing;
          fx.burst(o.x, H - 6, 16, ["#ffffff", hueOf(o).a], { speed: 46, shape: 1, up: 40, gravity: 80, size: 1.4 });
          floats.add(Math.max(16, Math.min(W - 16, o.x)), H - 22, "Missed", "#ffffff", 7.4);
          shake.add(0.35);
          sfx.wrong();
          hurtFlash(worldRef.current);
          setLives(sim.lives);
        } else if (e.kind === "toss") {
          for (const o of sim.things.slice(-e.n)) jets.push({ x: o.x, at: now });
          sfx.whoosh();
        } else if (e.kind === "over") {
          setOver(true);
        }
      }
      setScore(sim.score);
      setSliced(sim.sliced);
    };

    const stopLoop = runLoop((dt, now) => {
      const inp = inputRef.current;
      if (inp.segs.length) {
        for (const [ax, ay, bx, by] of inp.segs) handle(sim.slice(ax, ay, bx, by), now);
        inp.segs.length = 0;
      }
      if (inp.up) {
        inp.up = false;
        handle(sim.endStroke(), now);
      }
      handle(sim.step(dt), now);
      canvas.dataset.things = sim.things.map((t) => `${t.kind}:${t.x.toFixed(1)},${t.y.toFixed(1)}`).join(" ");

      const { scale, side: beside } = wideView(canvas, W, H);
      const [jx, jy] = shake.offset(dt, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (beside + jx) * scale, jy * scale);

      jets = jets.filter((j) => now - j.at < 620);
      for (const j of jets) {
        const run = (now - j.at) / 620;
        // Up fast and back down slowly, in the colours of the fire below. Pale light that faded was brown over the crystals.
        const tall = 84 * (run < 0.25 ? run / 0.25 : ((1 - run) / 0.75) ** 1.4);
        const l = ctx.createLinearGradient(0, H, 0, H - tall);
        l.addColorStop(0, "#ffd45e");
        l.addColorStop(0.3, "rgba(255,150,60,0.9)");
        l.addColorStop(0.65, "rgba(255,96,84,0.5)");
        l.addColorStop(1, "rgba(255,80,110,0)");
        ctx.fillStyle = l;
        const wide = 3.4 * (1 - run * 0.5);
        ctx.beginPath();
        ctx.moveTo(j.x - wide, H + 2);
        ctx.quadraticCurveTo(j.x - wide * 0.5, H - tall * 0.4, j.x, H - tall);
        ctx.quadraticCurveTo(j.x + wide * 0.5, H - tall * 0.4, j.x + wide, H + 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const o of sim.things) {
        if (o.kind === "bomb") {
          const beat = 0.5 + 0.5 * Math.sin(now / 110);
          glow(ctx, o.x, o.y, o.r * (2.3 + beat * 0.5), "#ffb03c", 0.75);
          stamp(ctx, "shatter-bomb", o.x, o.y, o.r, bomb, 1.75, Math.sin(o.rot) * 0.4);
          // The spark on the fuse.
          const tilt = Math.sin(o.rot) * 0.4;
          const fx0 = o.x + (Math.cos(tilt) * 0.54 + Math.sin(tilt) * 1.42) * o.r;
          const fy0 = o.y + (Math.sin(tilt) * 0.54 - Math.cos(tilt) * 1.42) * o.r;
          glow(ctx, fx0, fy0, 4.4 + beat, "#ffe27a", 1);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 0.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const at = (i / 6) * TAU + now / 90;
            const long = i % 2 ? 2.4 : 1.5;
            ctx.moveTo(fx0, fy0);
            ctx.lineTo(fx0 + Math.cos(at) * long, fy0 + Math.sin(at) * long);
          }
          ctx.stroke();
        } else {
          const hue = hueOf(o);
          const gold = o.kind === "gold";
          glow(ctx, o.x, o.y, o.r * (gold ? 2.8 : 1.9), gold ? "#ffe27a" : hue.a, gold ? 1 : 0.6);
          if (gold) {
            // The one to go for: rays turning round it.
            ctx.strokeStyle = "#fff3c0";
            ctx.lineWidth = 0.8;
            ctx.lineCap = "round";
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const at = (i / 10) * TAU + now / 700;
              ctx.moveTo(o.x + Math.cos(at) * o.r * 1.35, o.y + Math.sin(at) * o.r * 1.35);
              ctx.lineTo(o.x + Math.cos(at) * o.r * (i % 2 ? 1.6 : 1.85), o.y + Math.sin(at) * o.r * (i % 2 ? 1.6 : 1.85));
            }
            ctx.stroke();
          }
          drawStone(ctx, o.x, o.y, o.r, cutOf(o), hue, o.rot);
        }
      }

      // Halves fall apart, white along the cut.
      for (let i = halves.length - 1; i >= 0; i--) {
        const h = halves[i]!;
        h.vy += 90 * dt;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.rot += h.spin * dt;
        if (h.y > H + 12) {
          halves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot + h.cut);
        ctx.beginPath();
        ctx.rect(-h.r * 1.2, h.side > 0 ? 0 : -h.r * 1.2, h.r * 2.4, h.r * 1.2);
        ctx.clip();
        ctx.save();
        ctx.rotate(-h.cut);
        drawStone(ctx, 0, 0, h.r, h.shape, h.hue, 0);
        ctx.restore();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-h.r * 0.86, h.side > 0 ? 0 : -h.r * 0.13, h.r * 1.72, h.r * 0.13);
        ctx.restore();
      }

      if (blast) {
        const run = (now - blast.at) / 520;
        if (run > 1) blast = null;
        else {
          glow(ctx, blast.x, blast.y, 26 + run * 90, "#ffd98a", 1 - run);
          ctx.strokeStyle = "#ffffff";
          ctx.globalAlpha = 1 - run;
          ctx.lineWidth = 3.4 * (1 - run);
          ctx.beginPath();
          ctx.arc(blast.x, blast.y, 6 + run * 54, 0, TAU);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      fx.update(dt);
      fx.draw(ctx);

      const lens = (x: number, y: number, angle: number, long: number, wide: number) => {
        const dx = Math.cos(angle) * long;
        const dy = Math.sin(angle) * long;
        const nx = -Math.sin(angle) * wide;
        const ny = Math.cos(angle) * wide;
        ctx.beginPath();
        ctx.moveTo(x - dx, y - dy);
        ctx.quadraticCurveTo(x + nx, y + ny, x + dx, y + dy);
        ctx.quadraticCurveTo(x - nx, y - ny, x - dx, y - dy);
        ctx.fill();
      };
      cuts = cuts.filter((c) => now - c.at < 210);
      for (const c of cuts) {
        const run = (now - c.at) / 210;
        const long = c.long * (0.7 + run * 0.6);
        ctx.fillStyle = "rgba(170,255,226,0.55)";
        lens(c.x, c.y, c.angle, long, 4.4 * (1 - run));
        ctx.fillStyle = "#ffffff";
        lens(c.x, c.y, c.angle, long, 2.2 * (1 - run));
      }

      // The blade: a stroke of light, thin at both ends.
      const tr = inp.trail;
      while (tr.length && now - tr[0]!.t > 170) tr.shift();
      if (tr.length > 2) {
        for (const [wide, color] of [
          [3.6, "rgba(150,255,216,0.4)"],
          [2.1, "rgba(200,255,236,0.75)"],
          [1.05, "#ffffff"],
        ] as const) {
          ctx.fillStyle = color;
          ctx.beginPath();
          const back: [number, number][] = [];
          tr.forEach((p, i) => {
            const from = tr[Math.max(0, i - 1)]!;
            const to = tr[Math.min(tr.length - 1, i + 1)]!;
            const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
            const at = i / (tr.length - 1);
            const w = (wide * Math.min(1, at * 1.6) * Math.min(1, (1 - at) * 5 + 0.12)) / len;
            const nx = (from.y - to.y) * w;
            const ny = (to.x - from.x) * w;
            ctx.lineTo(p.x + nx, p.y + ny);
            back.push([p.x - nx, p.y - ny]);
          });
          for (const [x, y] of back.reverse()) ctx.lineTo(x, y);
          ctx.fill();
        }
        const tip = tr[tr.length - 1]!;
        glow(ctx, tip.x, tip.y, 6, "#e8fff8", 0.9);
      }
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0 || halves.length > 0 || !!blast;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [seed]);

  const toField = (e: React.PointerEvent) => toWorld(e, fieldRef.current!, W, H);
  const down = useRef<{ x: number; y: number } | null>(null);
  const lift = () => {
    down.current = null;
    inputRef.current.up = true;
  };

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      onFinish({ score: sim.score, rounds: [{ points: sim.score, quality: Math.min(1, sim.sliced / 80) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={a.game}>
      <GameHud round={sliced} label="Gems" prompt={over ? <span className={a.bad}>Out of lives</span> : "Swipe through the gems"} score={score} lives={{ left: lives, total: LIVES }} />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          const p = toField(e);
          down.current = p;
          inputRef.current.trail = [{ ...p, t: performance.now() }];
          setStarted(true);
        }}
        onPointerMove={(e) => {
          const prev = down.current;
          if (!prev) return;
          const p = toField(e);
          if (Math.hypot(p.x - prev.x, p.y - prev.y) < 0.6) return;
          inputRef.current.segs.push([prev.x, prev.y, p.x, p.y]);
          inputRef.current.trail.push({ ...p, t: performance.now() });
          down.current = p;
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        <div ref={worldRef} className={`${k.stage} ${a.field} ${a.world} ${s.mine}`}>
          <div ref={fieldRef} className={a.inner}>
            <svg className={s.wall} viewBox="0 0 100 140" aria-hidden>
              {WALL.map((d, i) => (
                <path key={i} d={d} fill={SHADES[i]} />
              ))}
            </svg>
            <Spires row={ROOF} tones={["#8f1540", "#a81c4a", "#d2406c"]} className={s.roof} />
            <Spires row={FAR} tones={["#a51a45", "#c22a56", "#e8557c"]} />
            <Spires row={AMETHYST} tones={["#7c2fc4", "#a350ea", "#d9a8ff"]} />
            <canvas ref={canvasRef} className={`${a.canvas} ${a.wide}`} data-testid="shatter-field" aria-label="Shatter. Swipe through gems, avoid bombs." />
            <Spires row={NEAR} tones={["#c4264f", "#f0527a", "#ffb0c2"]} />
          </div>
          {banner && (
            <div key={banner.k} className={a.banner}>
              <b>{banner.text}</b>
              <small>{banner.sub}</small>
            </div>
          )}
          {!started && !over && <span className={`${a.tapHint} ${s.tip}`}>Drag across them to cut</span>}
        </div>
      </div>
      <p className={k.hint}>Three or more in one swipe is a combo. Bombs cost a life.</p>
    </div>
  );
}
