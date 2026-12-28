"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HUES, type Hue } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, gem, glow, Particles, Shake, stamp } from "@/games/kit/arcade";
import { hurtFlash, runLoop } from "@/games/kit/arcade-loop";
import a from "@/games/kit/ArcadeField.module.css";
import k from "@/games/kit/Stage.module.css";
import { Tail } from "@/games/kit/tail";
import type { GameViewProps } from "@/platform/types";
import { createCourse, HopperSim, PX, sawY, SIZE, speedAt, VH, VW } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Hopper.module.css";

const TAU = Math.PI * 2;

function mix(from: string, to: string, t: number) {
  const pa = [1, 3, 5].map((n) => parseInt(from.slice(n, n + 2), 16));
  const pb = [1, 3, 5].map((n) => parseInt(to.slice(n, n + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i]! - v) * t)).join(",")})`;
}

/** A new land every 600 metres: its own sky, hills behind and ground to run on. */
const land = (name: string, sky: Hue, ground: Hue, jewel: Hue) => ({
  name,
  sky: [mix(sky.hi, sky.a, 0.25), sky.a] as const,
  haze: mix(sky.a, sky.b, 0.18),
  far: mix(sky.a, sky.b, 0.45),
  near: mix(sky.b, sky.mid, 0.35),
  light: `rgb(${sky.tint})`,
  sun: sky.a,
  ground,
  jewel,
});
const LANDS = [
  land("Lagoon", HUES.teal, HUES.green, HUES.violet),
  land("Aurora", HUES.indigo, HUES.violet, HUES.pink),
  land("Dusk", HUES.pink, HUES.orchid, HUES.violet),
  land("Ember", HUES.orange, HUES.amber, HUES.violet),
  land("Gold", HUES.amber, HUES.teal, HUES.violet),
];
const LAND_LEN = 6000;
const CLOUDS = Array.from({ length: 7 }, (_, i) => ({ x: i * 41, y: (i * 37) % 100, size: 0.7 + ((i * 13) % 7) / 9 }));

/** The runner: a lime cube with a face. In the air its mouth is open. */
const cube = (air: boolean) => (g: CanvasRenderingContext2D) => {
  const lime = HUES.lime;
  const box = (dy: number, h: number) => {
    g.beginPath();
    g.roundRect(-1, -1 + dy, 2, h, 0.52);
    g.fill();
  };
  g.fillStyle = lime.lo;
  box(0.16, 2);
  g.fillStyle = "#efffc0";
  box(0, 1.98);
  const l = g.createLinearGradient(-0.8, -1, 0.8, 1);
  l.addColorStop(0, "#dcff7c");
  l.addColorStop(0.5, "#a4ea3c");
  l.addColorStop(1, "#58b81c");
  g.fillStyle = l;
  g.beginPath();
  g.roundRect(-0.93, -0.92, 1.86, 1.84, 0.46);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath();
  g.roundRect(-0.66, -0.78, 0.8, 0.14, 0.07);
  g.fill();
  for (const x of [-0.1, 0.56]) {
    g.fillStyle = "#12401a";
    g.beginPath();
    g.ellipse(x, -0.14, 0.19, 0.25, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(x + 0.06, -0.24, 0.09, 0, TAU);
    g.fill();
  }
  g.fillStyle = "#ff9a78";
  g.globalAlpha = 0.6;
  for (const x of [-0.46, 0.82]) {
    g.beginPath();
    g.ellipse(x, 0.24, 0.14, 0.09, 0, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
  g.beginPath();
  if (air) {
    g.fillStyle = "#12401a";
    g.ellipse(0.23, 0.4, 0.17, 0.2, 0, 0, TAU);
    g.fill();
  } else {
    g.strokeStyle = "#12401a";
    g.lineWidth = 0.12;
    g.lineCap = "round";
    g.arc(0.23, 0.18, 0.27, 0.35, Math.PI - 0.35);
    g.stroke();
  }
};

function coin(g: CanvasRenderingContext2D) {
  const l = g.createLinearGradient(-0.7, -0.8, 0.7, 0.9);
  l.addColorStop(0, "#fff3b0");
  l.addColorStop(0.5, "#ffcf3a");
  l.addColorStop(1, "#d98a0c");
  g.fillStyle = "#8f5806";
  g.beginPath();
  g.arc(0, 0.12, 1, 0, TAU);
  g.fill();
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.fill();
  g.strokeStyle = "#fff3b0";
  g.lineWidth = 0.14;
  g.beginPath();
  g.arc(0, 0, 0.6, 0, TAU);
  g.stroke();
}

function sawBlade(g: CanvasRenderingContext2D) {
  const l = g.createLinearGradient(-0.7, -0.8, 0.7, 0.8);
  l.addColorStop(0, "#ffffff");
  l.addColorStop(0.5, "#c4d6f2");
  l.addColorStop(1, "#7f9ccb");
  g.fillStyle = l;
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const at = (i / 12) * TAU;
    g.lineTo(Math.cos(at) * 0.72, Math.sin(at) * 0.72);
    g.lineTo(Math.cos(at + 0.3) * 1.05, Math.sin(at + 0.3) * 1.05);
  }
  g.fill();
  g.fillStyle = HUES.ruby.b;
  g.beginPath();
  g.arc(0, 0, 0.42, 0, TAU);
  g.fill();
  g.fillStyle = HUES.ruby.a;
  g.beginPath();
  g.arc(-0.06, -0.08, 0.3, 0, TAU);
  g.fill();
}

function cloud(g: CanvasRenderingContext2D) {
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.roundRect(-1, 0, 2, 0.42, 0.21);
  g.fill();
  for (const [x, y, r] of [
    [-0.38, 0.03, 0.34],
    [0.2, -0.05, 0.46],
  ] as const) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
}

export function HopperGame({ seed, onFinish }: GameViewProps) {
  const course = useMemo(() => createCourse(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<HopperSim | null>(null);
  const [score, setScore] = useState(0);
  const [meters, setMeters] = useState(0);
  const [over, setOver] = useState<null | "gap" | "spike" | "saw" | "wall">(null);
  const [zone, setZone] = useState<{ n: number; name: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);
  const fxRef = useRef<{ fx: Particles; floats: Floaters; shake: Shake } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new HopperSim({ ...course, picks: course.picks.map((c) => ({ ...c })), spikes: course.spikes.map((x) => ({ ...x })) });
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const tail = new Tail(360);
    /** Dust under its feet: it lies behind the runner and stays where it was kicked up. */
    const dust = new Particles();
    fxRef.current = { fx: dust, floats, shake };
    const ghosts: { x: number; y: number; life: number; rot: number }[] = [];
    let spin = 0;
    let squash = 0;
    let lastShown = -1;
    let reached = 0;
    let before = 0;
    const stopFit = fitCanvas(canvas);

    /** Sky, sun, clouds and hills of one land, from `from` to `to` across the view. */
    const drawLand = (n: number, from: number, to: number, top: number, now: number) => {
      const l = LANDS[n % LANDS.length]!;
      ctx.save();
      if (from > 0 || to < VW) {
        ctx.beginPath();
        ctx.rect(from, -top - 4, to - from, VH + top + 8);
        ctx.clip();
      }
      const sky = ctx.createLinearGradient(0, -top, 0, 66);
      sky.addColorStop(0, l.sky[0]);
      sky.addColorStop(1, l.sky[1]);
      ctx.fillStyle = sky;
      ctx.fillRect(-4, -top - 4, VW + 8, VH + top + 8);
      const sunY = Math.min(24, 8 + (VH - 40 - top) * 0.2) - top * 0.35;
      glow(ctx, 116, sunY, 46, "#ffffff", 0.35);
      ctx.fillStyle = l.light;
      ctx.beginPath();
      ctx.arc(116, sunY, 13, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.3;
      for (const c of CLOUDS) {
        const x = ((((c.x - sim.d * 0.07 * c.size - now / 900) % 230) + 230) % 230) - 35;
        stamp(ctx, "hopper-cloud", x, -top + 9 + c.y * 0.01 * (top + 34), 12 * c.size, cloud, 1.1);
      }
      ctx.globalAlpha = 1;
      const hills = (color: string, base: number, pace: number, a1: number, w1: number, a2: number, w2: number) => {
        const off = sim.d * pace;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-4, VH + 4);
        for (let x = -4; x <= VW + 4; x += 4) ctx.lineTo(x, base + Math.sin((x + off) / w1) * a1 + Math.sin((x + off) / w2) * a2);
        ctx.lineTo(VW + 4, VH + 4);
        ctx.fill();
      };
      // Under a phone's tall sky the hills stand higher.
      hills(l.haze, 32 - top * 0.42, 0.06, 11, 37, 4, 14);
      hills(l.far, 44 - top * 0.2, 0.12, 9, 30, 3, 11);
      hills(l.near, 59 - top * 0.05, 0.3, 6, 22, 2, 9);
      ctx.restore();
    };

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "pick") {
          const px = e.pick.x - sim.d;
          if (e.pick.kind === "coin") {
            fx.burst(px, e.pick.y, 9, ["#ffe27a", "#ffffff"], { speed: 36, size: 0.9 });
            sfx.coin();
          } else if (e.pick.kind === "gem") {
            fx.ring(px, e.pick.y, 18, "#e0d2ff", 52, 1);
            fx.burst(px, e.pick.y, 18, [HUES.violet.a, "#ffffff"], { speed: 56, shape: 1, size: 1.2 });
            floats.add(px + 8, e.pick.y - 8, "+50", "#ffe27a", 9);
            sfx.sparkle();
          } else {
            fx.ring(px, e.pick.y, 16, HUES.ice.a, 46, 1);
            floats.add(px + 10, e.pick.y - 8, "Shield", "#bfeaff", 8);
            sfx.sparkle();
          }
        }
        if (e.kind === "land") {
          squash = e.hard ? 1.3 : 1;
          dust.burst(PX + SIZE / 2, sim.y + SIZE - 0.5, e.hard ? 14 : 9, ["#ffffff", "#dcff7c"], { speed: 34, size: 1, gravity: 60, up: 10 });
          if (e.hard) shake.add(0.15);
          sfx.place();
        }
        if (e.kind === "near") {
          floats.add(e.x, e.y - 3, "Close! +5", "#ffe27a", 7);
          sfx.blip(0.7);
        }
        if (e.kind === "shield") {
          fx.ring(e.x, e.y + SIZE / 2, 26, HUES.ice.a, 76, 1.2);
          shake.add(0.4);
          floats.add(e.x + 6, e.y - 8, "Saved!", "#bfeaff", 9);
          sfx.hit(3);
        }
        if (e.kind === "crash") {
          const cy = Math.min(VH - 4, sim.y + SIZE / 2);
          fx.burst(PX + SIZE / 2, cy, 36, ["#dcff7c", HUES.lime.a, "#ffffff"], { speed: 88, size: 1.7, gravity: 120, shape: 2 });
          fx.ring(PX + SIZE / 2, cy, 22, "#ffffff", 66, 0.9);
          shake.add(0.9);
          hurtFlash(fieldRef.current);
          setOver(e.why);
          sfx.thud();
        }
      }
      const shown = sim.score;
      if (shown !== lastShown) {
        lastShown = shown;
        setScore(shown);
        setMeters(Math.floor(sim.d / 10));
      }
      const n = Math.floor(sim.d / LAND_LEN);
      if (n !== reached) {
        reached = n;
        setZone({ n: now, name: LANDS[n % LANDS.length]!.name });
        sfx.solved();
      }
      canvas.dataset.grounded = sim.grounded ? "1" : "0";

      const ran = sim.d - before;
      before = sim.d;
      const scale = canvas.width / VW;
      const top = canvas.height / scale - VH;
      const [ox, oy] = shake.offset(dt, 2.4);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, ox * scale, (top + oy) * scale);

      // The next land begins behind a curtain of light that you run through.
      const border = n > 0 ? n * LAND_LEN + VW - sim.d : -99;
      if (border > 0) drawLand(n - 1, -4, border, top, now);
      drawLand(n, Math.max(-4, border), VW + 4, top, now);
      if (border > -8) {
        for (const [wide, alpha] of [
          [7, 0.3],
          [2.4, 0.8],
        ] as const) {
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.fillRect(border - wide / 2, -top - 4, wide, VH + top + 8);
        }
      }

      // Lava waits at the bottom of the gaps.
      for (const [y, pace, color, rim] of [
        [80.5, 420, HUES.orange.a, "#ffe9a8"],
        [83.5, -330, HUES.ember.a, "#ffc27a"],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(-6, VH + 4);
        for (let x = -6; x <= VW + 4; x += 4) ctx.lineTo(x, y + Math.sin((x + sim.d) / 5.4 + now / pace) * 1.1);
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.lineTo(VW + 6, VH + 4);
        ctx.fillStyle = color;
        ctx.fill();
      }

      // Ground and ledges, in the colours of the land they lie in.
      for (const p of sim.course.platforms) {
        const x0 = p.x0 - sim.d;
        const x1 = p.x1 - sim.d;
        if (x1 < -5) continue;
        if (x0 > VW + 5) break;
        const g = LANDS[Math.floor(Math.max(0, p.x0 - VW) / LAND_LEN) % LANDS.length]!.ground;
        if (p.ledge) {
          glow(ctx, (x0 + x1) / 2, p.top + 4, (x1 - x0) * 0.6, g.a, 0.5);
          ctx.fillStyle = g.lo;
          ctx.beginPath();
          ctx.roundRect(x0, p.top + 1.4, x1 - x0, 4.4, 2.2);
          ctx.fill();
          ctx.fillStyle = `rgb(${g.tint})`;
          ctx.beginPath();
          ctx.roundRect(x0, p.top, x1 - x0, 4.4, 2.2);
          ctx.fill();
          ctx.fillStyle = g.a;
          ctx.beginPath();
          ctx.roundRect(x0, p.top + 0.9, x1 - x0, 3.5, 1.8);
          ctx.fill();
          continue;
        }
        const body = ctx.createLinearGradient(0, p.top, 0, VH + 2);
        body.addColorStop(0, g.b);
        body.addColorStop(1, g.mid);
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.roundRect(x0, p.top, x1 - x0, VH - p.top + 30, [3, 3, 0, 0]);
        ctx.fill();
        // Stones set in it, so you see how fast it goes by.
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        for (let at = p.x0 + 6; at < p.x1 - 8; at += 11) {
          const down = 7.5 + ((at * 7) % 8);
          ctx.beginPath();
          ctx.roundRect(at - sim.d, p.top + down, 5, 2, 1);
          ctx.fill();
        }
        ctx.fillStyle = g.a;
        ctx.beginPath();
        ctx.roundRect(x0, p.top, x1 - x0, 4.4, [3, 3, 1.5, 1.5]);
        ctx.fill();
        ctx.fillStyle = `rgb(${g.tint})`;
        ctx.beginPath();
        ctx.roundRect(x0 + 0.6, p.top, x1 - x0 - 1.2, 1.1, 0.55);
        ctx.fill();
      }

      for (const sp of sim.course.spikes) {
        const x = sp.x - sim.d;
        if (x < -10) continue;
        if (x > VW + 10) break;
        glow(ctx, x + sp.w / 2, sp.top - 3, 10, HUES.ruby.a, 0.8);
        ctx.fillStyle = HUES.ruby.b;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 0.7;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(x, sp.top + 0.4);
        ctx.lineTo(x + sp.w / 2, sp.top - 8);
        ctx.lineTo(x + sp.w, sp.top + 0.4);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.fillStyle = "#ff8ea4";
        ctx.beginPath();
        ctx.moveTo(x + 0.3, sp.top + 0.2);
        ctx.lineTo(x + sp.w / 2, sp.top - 7.7);
        ctx.lineTo(x + sp.w * 0.42, sp.top + 0.2);
        ctx.fill();
      }
      for (const sw of sim.course.saws) {
        const x = sw.x - sim.d;
        if (x < -10) continue;
        if (x > VW + 10) break;
        const y = sawY(sw, sim.t);
        if (sw.amp > 0.5) {
          ctx.strokeStyle = "rgba(255,255,255,0.5)";
          ctx.lineWidth = 1.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x, sw.y - sw.amp);
          ctx.lineTo(x, sw.y + sw.amp);
          ctx.stroke();
        }
        glow(ctx, x, y, sw.r * 2.2, HUES.ruby.a, 0.8);
        stamp(ctx, "hopper-saw", x, y, sw.r, sawBlade, 1.12, -now / 90);
      }
      for (const c of sim.course.picks) {
        if (c.taken) continue;
        const x = c.x - sim.d;
        if (x < -6) continue;
        if (x > VW + 6) break;
        if (c.kind === "coin") {
          ctx.save();
          ctx.translate(x, c.y);
          ctx.scale(Math.max(0.2, Math.abs(Math.cos(now / 240 + c.x))), 1);
          stamp(ctx, "hopper-coin", 0, 0, 2.6, coin, 1.15);
          ctx.restore();
        } else if (c.kind === "gem") {
          const y = c.y + Math.sin(now / 300) * 1.2;
          const jewel = LANDS[Math.floor(Math.max(0, c.x - VW) / LAND_LEN) % LANDS.length]!.jewel;
          glow(ctx, x, y, 11, "#ffffff", 0.7);
          gem(ctx, x, y, 4.6, jewel, Math.sin(now / 420) * 0.2);
        } else {
          glow(ctx, x, c.y, 10, HUES.ice.a, 0.8);
          ctx.strokeStyle = "#e8f9ff";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, c.y, 4.6 + Math.sin(now / 200) * 0.3, 0, TAU);
          ctx.stroke();
          ctx.fillStyle = "#e8f9ff";
          ctx.beginPath();
          ctx.moveTo(x, c.y - 2.9);
          ctx.lineTo(x + 2.4, c.y - 1.7);
          ctx.quadraticCurveTo(x + 2.4, c.y + 1.6, x, c.y + 3);
          ctx.quadraticCurveTo(x - 2.4, c.y + 1.6, x - 2.4, c.y - 1.7);
          ctx.fill();
        }
      }

      for (const d of dust.list) d.x -= ran;
      dust.update(dt);
      dust.draw(ctx);
      // The runner: a ribbon behind it, copies of itself on a double jump, squashed when it lands.
      if (!sim.over) {
        const mx = PX + SIZE / 2;
        const my = sim.y + SIZE / 2;
        spin = sim.grounded ? 0 : spin + dt * (sim.jumps === 2 ? 15 : 8);
        if (!sim.grounded && sim.jumps === 2) ghosts.push({ x: mx, y: my, life: 1, rot: spin });
        squash = Math.max(0, squash - dt * 6);
        tail.shift(-ran);
        tail.push(mx, my, now);
        tail.draw(ctx, "#dcff7c", 2.9, 0.4);
        tail.draw(ctx, "#ffffff", 0.9, 0.75);
        for (let i = ghosts.length - 1; i >= 0; i--) {
          const gh = ghosts[i]!;
          gh.life -= dt * 4;
          gh.x -= speedAt(sim.t) * dt;
          if (gh.life <= 0) {
            ghosts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = gh.life * 0.3;
          ctx.translate(gh.x, gh.y);
          ctx.rotate(gh.rot);
          ctx.fillStyle = "#dcff7c";
          ctx.beginPath();
          ctx.roundRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE, 1.8);
          ctx.fill();
          ctx.restore();
        }
        glow(ctx, mx, my, 12, "#dcff7c", 0.65);
        ctx.save();
        const stretch = sim.grounded ? 0 : Math.max(-0.15, Math.min(0.15, -sim.vy / 1400));
        // Squash toward the ground, not toward the middle.
        ctx.translate(mx, my + squash * 0.8);
        if (!sim.grounded) ctx.rotate(spin);
        ctx.scale(1 + squash * 0.2 - stretch, 1 - squash * 0.2 + stretch);
        stamp(ctx, sim.grounded ? "hopper-run" : "hopper-air", 0, sim.grounded ? Math.sin(now / 45) * 0.2 - 0.3 : 0, SIZE * 0.58, cube(!sim.grounded), 1.25);
        ctx.restore();
        if (sim.shield) {
          ctx.strokeStyle = "#e8f9ff";
          ctx.lineWidth = 1;
          ctx.fillStyle = "rgba(160,226,255,0.3)";
          ctx.beginPath();
          ctx.arc(mx, my, SIZE * 1.02 + Math.sin(now / 150) * 0.3, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        if (sim.grounded && Math.random() < dt * 24) dust.burst(PX, sim.y + SIZE - 0.5, 1, "#ffffff", { speed: 12, size: 0.8, decay: 2.4, up: 6 });
      }
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0 || shake.t > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [course]);

  const press = () => {
    const ev = simRef.current?.press() ?? [];
    for (const e of ev)
      if (e.kind === "jump") {
        sfx.jump(e.double);
        const f = fxRef.current;
        const sim = simRef.current;
        if (f && sim) f.fx.burst(PX + SIZE / 2, sim.y + SIZE, e.double ? 10 : 5, e.double ? ["#ffffff", "#dcff7c"] : "#ffffff", { speed: e.double ? 38 : 20, size: 0.9 });
      }
  };
  const release = () => simRef.current?.release();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        if (!e.repeat) press();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") release();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      const pts = sim.score;
      onFinish({ score: pts, rounds: [{ points: pts, quality: Math.min(1, sim.d / 8000) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const crashText = over === "spike" ? "Spiked" : over === "saw" ? "Sawn" : over === "wall" ? "Bonk!" : "Fell";
  return (
    <div className={a.game}>
      <GameHud round={meters} label="Metres" prompt={over ? <span className={a.bad}>{crashText}</span> : meters < 8 ? "Tap to jump" : "Faster now…"} score={score} />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture?.(e.pointerId);
          } catch {
            /* synthetic pointer */
          }
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div ref={fieldRef} className={`${k.stage} ${a.field} ${s.view}`}>
          <canvas ref={canvasRef} className={a.canvas} data-testid="hopper-field" aria-label="Hopper. Tap to jump, hold to jump higher, tap again in the air to jump twice." />
          {zone && !over && (
            <div key={zone.n} className={a.banner}>
              <b>{zone.name}</b>
            </div>
          )}
        </div>
      </div>
      <p className={k.hint}>
        Hold for height, tap again mid-air to double-jump. Gems are 50.<span className={k.keys}> On a keyboard: Space.</span>
      </p>
    </div>
  );
}
