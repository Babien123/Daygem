"use client";

import { useEffect, useRef, useState } from "react";
import { HUES, type Hue } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, gem, glow, Particles, Shake, sunglow, wideView } from "@/games/kit/arcade";
import { hurtFlash, runLoop } from "@/games/kit/arcade-loop";
import { Horizon } from "@/games/kit/Horizon";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { FlutterSim, H, MR, MX, PILLAR_W, type Pillar, speedAt, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Flutter.module.css";

/** The crystals change colour for every ten you get past. */
const TENS = [HUES.violet, HUES.blue, HUES.teal, HUES.pink, HUES.indigo, HUES.green];
const FLOOR = H - 6;
/** Over the field, and on both sides of it for a computer. */
const STARS = Array.from({ length: 130 }, (_, i) => ({ x: Math.round((((i * 137.1 + 105) % 380) - 140) * 10) / 10, y: Math.round(((i * 23.3 + 4) % 92) * 10) / 10, r: 0.22 + ((i * 7) % 5) * 0.09 }));
/** How far before the field the crystals begin to grow. */
const GROW = 15;

/** One wing of the butterfly, seen from above with the head up, in the cover's own numbers (about 90 out from the body). */
const WING: [string, number[]][] = [
  ["#f2fdff", [4, -6, 22, -64, 70, -58]],
  ["#9deaff", [4, -6, 70, -58, 84, -22]],
  ["#45b6f4", [4, -6, 84, -22, 56, 6]],
  ["#d9c4ff", [4, 2, 56, 6, 62, 40]],
  ["#9a78ff", [4, 2, 62, 40, 24, 50]],
];
const WING_RIM = [4, -6, 22, -64, 70, -58, 84, -22, 56, 6, 62, 40, 24, 50, 4, 2];

export function FlutterGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<FlutterSim | null>(null);
  const fxRef = useRef<Particles | null>(null);
  const flapAt = useRef(0);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(0);
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new FlutterSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    /** Dust from the wings. It hangs in the air, so it drifts away with the crystals. */
    const dust = new Particles();
    fxRef.current = dust;
    const floats = new Floaters(0);
    const shake = new Shake();
    /** How far it has flown, and where it was on the way: the ribbon behind it. */
    let flown = 0;
    const trail: { y: number; at: number }[] = [];
    let lit = 0;
    /** The crystals on the screen and which one each is, counted from the start. A wide screen still shows the ones you have left behind. */
    const row: { p: Pillar; n: number }[] = [];
    let planted = 0;
    const stopFit = fitCanvas(canvas);

    const ribbon = ["#7fe0ff", "#ffffff"].map((color) => {
      const l = ctx.createLinearGradient(MX - 26, 0, MX, 0);
      l.addColorStop(0, `${color}00`);
      l.addColorStop(1, color);
      return l;
    });
    const poly = (color: string, p: number[]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
      ctx.closePath();
      ctx.fill();
    };

    /** A cut crystal from the edge of the field to its point at `end`: three long sides, each in its own light. `up` = +1 hangs from the roof, -1 stands on the floor. */
    const crystal = (x: number, end: number, up: 1 | -1, hue: Hue, bright: number) => {
      const from = up > 0 ? -4 : H + 4;
      const w = PILLAR_W;
      const shoulder = end - up * 3.2;
      const tip = x + w * 0.42;
      glow(ctx, x + w / 2, end - up * 4, 17, hue.a, 0.55 + bright * 0.45);
      poly(hue.b, [x, from, x + w, from, x + w, shoulder, tip, end, x, shoulder]);
      poly(hue.a, [x, from, x + w * 0.36, from, tip, end, x, shoulder]);
      poly(hue.hi, [x + w * 0.72, from, x + w, from, x + w, shoulder, tip, end]);
      ctx.globalAlpha = 0.55;
      poly(`rgb(${hue.tint})`, [x + w * 0.09, from, x + w * 0.2, from, tip - w * 0.13, end - up * 4.4, x + w * 0.09, shoulder - up * 3]);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = bright > 0 ? "#ffffff" : `rgb(${hue.tint})`;
      ctx.lineWidth = 0.55 + bright * 0.7;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x, from);
      ctx.lineTo(x, shoulder);
      ctx.lineTo(tip, end);
      ctx.lineTo(x + w, shoulder);
      ctx.lineTo(x + w, from);
      ctx.stroke();
    };

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "pass") {
          sfx.correct(Math.min(5, Math.floor(sim.passed / 5)));
          floats.add(MX + 7, sim.y - 11, "+10", "#ffffff", 6);
          lit = 1;
          if (sim.passed % 10 === 0) {
            fx.ring(MX, sim.y, 26, "#ffe27a", 66, 1.1);
            sfx.solved();
          }
          setScore(sim.score);
          setPassed(sim.passed);
        } else if (e.kind === "gem") {
          fx.burst(e.x, e.y, 22, [HUES.gold.a, "#ffffff"], { speed: 58, shape: 1, size: 1.2 });
          fx.ring(e.x, e.y, 14, "#ffe27a", 44, 0.9);
          floats.add(e.x + 8, e.y - 6, "+25", "#ffd84d", 8);
          shake.add(0.15);
          sfx.sparkle();
          setScore(sim.score);
        } else if (e.kind === "crash") {
          fx.burst(MX, sim.y, 36, ["#ffffff", "#7fe0ff", "#b79bff", "#ff9ad0"], { speed: 78, shape: 1, gravity: 90, size: 1.5 });
          shake.add(0.9);
          hurtFlash(worldRef.current);
          sfx.thud();
          setOver(true);
        }
      }
      canvas.dataset.y = sim.y.toFixed(1);
      const nextP = sim.pillars.find((p) => p.x + PILLAR_W > MX - MR);
      canvas.dataset.gap = nextP ? sim.gapCenter(nextP).toFixed(1) : "";
      const ran = sim.started && !sim.over ? speedAt(sim.passed) * dt : 0;
      flown += ran;
      for (const p of dust.list) p.x -= ran;

      const { scale, side: beside } = wideView(canvas, W, H);
      const [ox, oy] = shake.offset(dt, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (beside + ox) * scale, oy * scale);

      lit = Math.max(0, lit - dt * 3);
      for (const p of sim.pillars) if (!row.some((c) => c.p === p)) row.push({ p, n: planted++ });
      // The game forgets a crystal once it has left the field. From there on it slides away here.
      for (const c of row) if (!sim.pillars.includes(c.p)) c.p.x -= ran;
      while (row.length && row[0]!.p.x < -beside - PILLAR_W - 14) row.shift();
      for (const { p, n } of row) {
        // They grow out of the roof and the floor just before the field, so a wide screen shows you no more of what is coming than a phone does.
        const grown = 1 - (1 - Math.max(0, Math.min(1, (W + GROW - p.x) / GROW))) ** 3;
        if (!grown) continue;
        const gy = sim.gapCenter(p);
        const hue = TENS[Math.floor(n / 10) % TENS.length]!;
        const bright = n === sim.passed - 1 ? lit : 0;
        crystal(p.x, -8 + (gy - p.gapH / 2 + 8) * grown, 1, hue, bright);
        crystal(p.x, H + 8 + (gy + p.gapH / 2 - H - 8) * grown, -1, hue, bright);
        if (p.gem && !p.gemTaken) {
          const y = gy + Math.sin(now / 250 + p.phase) * 1.2;
          sunglow(ctx, p.x + PILLAR_W / 2, y, 11 * grown, HUES.gold.a, 0.85);
          gem(ctx, p.x + PILLAR_W / 2, y, 3.9 * grown, HUES.gold, Math.sin(now / 500 + p.phase) * 0.2);
        }
      }

      // The crystal floor slides by underneath.
      ctx.fillStyle = HUES.orchid.b;
      ctx.fillRect(-beside - 4, FLOOR, W + beside * 2 + 8, 12);
      for (let x = -(flown % 16) - 16 * Math.ceil(beside / 16 + 1); x < W + beside + 16; x += 16) {
        poly(HUES.orchid.a, [x, FLOOR, x + 9, FLOOR, x + 5, H + 4]);
        poly(HUES.orchid.hi, [x + 9, FLOOR, x + 16, FLOOR, x + 13, H + 4]);
      }
      ctx.fillStyle = `rgb(${HUES.orchid.tint})`;
      ctx.fillRect(-beside - 4, FLOOR, W + beside * 2 + 8, 0.7);

      if (!sim.over) {
        const since = (now - flapAt.current) / 1000;
        trail.push({ y: sim.y, at: flown });
        while (trail.length && flown - trail[0]!.at > 28) trail.shift();
        if (sim.started && trail.length > 2) {
          ctx.lineJoin = "round";
          ctx.lineCap = "butt";
          ctx.beginPath();
          for (const p of trail) ctx.lineTo(MX - 1 - (flown - p.at), p.y + 1);
          ctx.strokeStyle = ribbon[0]!;
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = 3.6;
          ctx.stroke();
          ctx.strokeStyle = ribbon[1]!;
          ctx.globalAlpha = 0.9;
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        dust.update(dt);
        dust.draw(ctx);

        // Wings clap shut on every flap and spread again as it glides.
        const open = sim.started ? 1 - 0.82 * Math.exp(-since * 9) * Math.cos(Math.min(1.5, since * 9)) + Math.sin(now / 160) * 0.05 : 0.66 + 0.34 * Math.sin(now / 130);
        const tilt = 0.5 + Math.max(-0.55, Math.min(0.95, sim.vy / 170));
        glow(ctx, MX, sim.y, 14, "#8fe6ff", 0.8);
        ctx.save();
        ctx.translate(MX, sim.y);
        ctx.rotate(tilt);
        ctx.scale(0.094, 0.094);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        for (const side of [-0.86, 1]) {
          ctx.save();
          ctx.scale(side * Math.max(0.16, open), 1);
          for (const [color, points] of WING) poly(color, points);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          for (let i = 0; i < WING_RIM.length; i += 2) ctx.lineTo(WING_RIM[i]!, WING_RIM[i + 1]!);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(56, -36, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.restore();
        }
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-3, -30);
        ctx.quadraticCurveTo(-11, -48, -22, -54);
        ctx.moveTo(3, -30);
        ctx.quadraticCurveTo(10, -50, 19, -58);
        ctx.stroke();
        ctx.fillStyle = "#ff9ad0";
        ctx.beginPath();
        ctx.ellipse(0, 9, 8.5, 32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffe3f3";
        ctx.beginPath();
        ctx.ellipse(-2, 4, 4, 25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, -25, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (sim.started && Math.random() < dt * 34) dust.burst(MX - 4, sim.y + 2 + Math.random() * 3, 1, ["#ffffff", "#9deaff", "#ffc4e6"], { speed: 9, size: 0.8, decay: 1.5, gravity: 14 });
      } else {
        dust.update(dt);
        dust.draw(ctx);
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
  }, [seed]);

  const flap = () => {
    const sim = simRef.current;
    if (!sim || sim.over) return;
    sim.flap();
    flapAt.current = performance.now();
    setStarted(true);
    sfx.jump(false);
    fxRef.current?.burst(MX - 2, sim.y + 3, 5, ["#ffffff", "#9deaff"], { speed: 20, size: 0.7, gravity: 30 });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        if (!e.repeat) flap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      onFinish({ score: sim.score, rounds: [{ points: sim.score, quality: Math.min(1, sim.passed / 40) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const tens = Math.floor(passed / 10) * 10;
  return (
    <div className={a.game}>
      <GameHud round={passed} label="Pillars" prompt={over ? <span className={a.bad}>Crashed</span> : passed >= 10 ? <span className={a.good}>Keep going</span> : "Tap to flap"} score={score} />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          flap();
        }}
      >
        <div ref={worldRef} className={`${k.stage} ${a.field} ${a.world} ${s.night}`}>
          <div className={`${a.inner} ${s.back}`}>
            <svg className={s.sky} viewBox="0 0 100 140" aria-hidden>
              <defs>
                <radialGradient id="flutter-halo">
                  <stop offset="0.3" stopColor="#ffa6e2" stopOpacity="0.75" />
                  <stop offset="1" stopColor="#ff9ae0" stopOpacity="0" />
                </radialGradient>
                {/* Shade over a flat light disc: phones that force dark pages repaint light gradients. */}
                <radialGradient id="flutter-moon" cx="0.36" cy="0.32" r="0.8">
                  <stop offset="0.2" stopColor="#ffb040" stopOpacity="0" />
                  <stop offset="1" stopColor="#ff9a34" stopOpacity="0.85" />
                </radialGradient>
              </defs>
              {STARS.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#ffffff" opacity={0.4 + (i % 4) * 0.15} />
              ))}
              <g className={s.moon}>
                <circle cx="70" cy="42" r="38" fill="url(#flutter-halo)" />
                <circle cx="70" cy="42" r="14" fill="#fff0c0" />
                <circle cx="70" cy="42" r="14" fill="url(#flutter-moon)" />
                <g fill="#f5a94e" opacity="0.4">
                  <circle cx="65" cy="37" r="2.6" />
                  <circle cx="75" cy="46" r="3.4" />
                  <circle cx="67" cy="49" r="1.6" />
                </g>
              </g>
            </svg>
          </div>
          <Horizon kind="peaks" />
          <div className={a.inner}>
            <canvas ref={canvasRef} className={`${a.canvas} ${a.wide}`} data-testid="flutter-field" aria-label="Flutter. Tap to flap through the gaps." />
          </div>
          {tens > 0 && !over && (
            <div key={tens} className={a.banner}>
              <b>{tens} pillars!</b>
              <small>Tighter now</small>
            </div>
          )}
          {!started && !over && <span className={a.tapHint}>Tap to start flapping</span>}
        </div>
      </div>
      <p className={k.hint}>
        Small, steady taps beat big ones.<span className={k.keys}> On a keyboard: Space.</span>
      </p>
    </div>
  );
}
