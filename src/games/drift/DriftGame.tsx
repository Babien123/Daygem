"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, glow, orb, Particles, Shake, slab, sunglow, wideView } from "@/games/kit/arcade";
import { hurtFlash, roundRect, runLoop, toWorld } from "@/games/kit/arcade-loop";
import a from "@/games/kit/ArcadeField.module.css";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createGates, DriftSim, type Gate, GATE_H, H, ORB_R, ORB_Y, speedAt, W } from "./logic";
import { sfx } from "@/platform/sfx";
import { SKIES, Sky } from "./sky";
import s from "./Drift.module.css";

const GOLD = HUES.gold;
/** A new colour of gate for every ten you pass. */
const TENS = [HUES.violet, HUES.indigo, HUES.blue, HUES.ice, HUES.teal, HUES.green];
/** Light rushing past: where each streak runs, how far apart, and how much faster than the gates. */
const STREAKS = Array.from({ length: 18 }, (_, i) => ({ x: (i * 37.7 + 3) % 100, from: (i * 61) % 190, pace: 0.9 + ((i * 29) % 10) / 11, wide: 0.35 + (i % 3) * 0.22 }));

export function DriftGame({ seed, onFinish }: GameViewProps) {
  const gates = useMemo(() => createGates(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** The shaft from edge to edge of the screen, and the part of it you fly in. */
  const worldRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<DriftSim | null>(null);
  const roundsRef = useRef<RoundOutcome[]>([]);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(0);
  const [milestone, setMilestone] = useState<{ n: number; gates: number } | null>(null);
  const [streak, setStreak] = useState(0);
  const [over, setOver] = useState(false);
  /** The sky you fly in, a new one for every ten gates, and the last one that has come in all the way. */
  const land = Math.min(SKIES - 1, Math.floor(passed / 10));
  const [settled, setSettled] = useState(0);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new DriftSim(gates);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const stopFit = fitCanvas(canvas);
    const sky = new Sky();
    /** Where the light has been, with how far the gates had fallen then, so the ribbon hangs still in the shaft and drifts away below. */
    const trail: { x: number; at: number }[] = [];
    const rings: { x: number; life: number; color: string; w: number }[] = [];
    /** Gates taken through the middle stay gold as they fall away. */
    const golden = new Set<number>();
    let hit = -1;
    let clean = 0;
    let pulse = 0;
    let total = 0;

    /** The ribbon fades out toward the bottom of the shaft. */
    const fade = (color: string) => {
      const l = ctx.createLinearGradient(0, ORB_Y, 0, H - 1);
      l.addColorStop(0, color);
      l.addColorStop(1, `${color}00`);
      return l;
    };
    const RIBBON = [
      { stroke: fade("#ff6a2a"), width: 6.2, alpha: 0.4 },
      { stroke: fade("#ffb02e"), width: 3.8, alpha: 0.95 },
      { stroke: fade("#fff6d0"), width: 1.3, alpha: 1 },
    ];

    /** How much of the shaft shows on either side of the part you fly in. */
    let side = 0;
    const drawGate = (g: Gate, y: number) => {
      const past = g.index < sim.next;
      const hue = g.index === hit ? HUES.ruby : golden.has(g.index) ? GOLD : TENS[Math.min(TENS.length - 1, Math.floor(g.index / 10))]!;
      const left = g.cx - g.gap / 2;
      const right = g.cx + g.gap / 2;
      const mid = y + GATE_H / 2;
      if (!past) {
        // The two ends light up the opening, and a gold thread marks how much of it counts as the middle.
        glow(ctx, left - 2, mid, 11, hue.a, 0.75);
        glow(ctx, right + 2, mid, 11, hue.a, 0.75);
        sunglow(ctx, g.cx, mid, g.gap * 0.36, GOLD.a, 0.42);
        ctx.fillStyle = "#ffdb6a";
        roundRect(ctx, g.cx - g.gap * 0.15, mid - 0.45, g.gap * 0.3, 0.9, 0.45);
        ctx.fill();
      }
      ctx.globalAlpha = past ? 0.55 : 1;
      for (const [from, to] of [
        [-8 - side, left],
        [right, W + 8 + side],
      ] as const) {
        ctx.fillStyle = "rgba(86,6,56,0.34)";
        roundRect(ctx, from, y + 2, to - from, GATE_H, GATE_H / 2);
        ctx.fill();
        slab(ctx, from, y, to - from, GATE_H, GATE_H / 2, hue, 0.95);
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        roundRect(ctx, from, y + 0.7, to - from - (to === left ? 2.6 : 0) + (from === right ? -2.6 : 0), 0.62, 0.31);
        ctx.save();
        if (from === right) ctx.translate(2.6, 0);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(to === left ? left - GATE_H / 2 : right + GATE_H / 2, mid - 0.4, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "pass") {
          total += e.points;
          roundsRef.current.push({ points: e.points, quality: e.clean ? 1 : 0.6 });
          setScore(total);
          setPassed(sim.next);
          clean = e.clean ? clean + 1 : 0;
          setStreak(clean);
          pulse = 1;
          if (e.clean) {
            golden.add(e.gate.index);
            sfx.coin();
          } else sfx.hit(sim.next);
          const hue = e.clean ? GOLD : TENS[Math.min(TENS.length - 1, Math.floor(e.gate.index / 10))]!;
          rings.push({ x: e.gate.cx, life: 1, color: hue.a, w: e.gate.gap });
          floats.add(Math.max(14, Math.min(W - 14, sim.x)), ORB_Y - 13, `+${e.points}`, e.clean ? "#ffd84d" : "#ffffff", e.clean ? 9 : 6.5);
          fx.burst(e.gate.cx, ORB_Y, e.clean ? 20 : 8, e.clean ? ["#ffe27a", "#ffffff", GOLD.a] : [hue.a, "#ffffff"], { speed: e.clean ? 62 : 38, size: 1.2, gravity: 60, shape: e.clean ? 1 : 0 });
          if (e.clean) shake.add(0.16);
          if (sim.next % 10 === 0) {
            sfx.levelUp();
            fx.ring(sim.x, ORB_Y, 26, "#ffe27a", 78, 1.2);
            setMilestone({ n: now, gates: sim.next });
          }
        } else {
          hit = e.gate.index;
          fx.burst(sim.x, ORB_Y, 34, ["#ffe27a", "#ffffff", "#ff8a3a"], { speed: 84, size: 1.5, gravity: 70, shape: 1 });
          fx.ring(sim.x, ORB_Y, 22, HUES.ruby.a, 70, 1.2);
          clean = 0;
          setStreak(0);
          shake.add(1);
          hurtFlash(worldRef.current);
          sfx.thud();
          setOver(true);
        }
      }
      // Exposed for automated playtests.
      if (fieldRef.current) fieldRef.current.dataset.gap = String(gates[sim.next]?.cx.toFixed(1) ?? "");
      if (!sim.over) trail.push({ x: sim.x, at: sim.fallen });
      while (trail.length && sim.fallen - trail[0]!.at > H - ORB_Y + 3) trail.shift();

      // Draw, in field units.
      const view = wideView(canvas, W, H);
      const scale = view.scale;
      side = view.side;
      const [ox, oy] = shake.offset(dt, 2.6);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (side + ox) * scale, oy * scale);

      sky.back(ctx, scale, side, sim.fallen);

      // The faster it goes, the longer the light streaks past.
      const fast = Math.min(1, (speedAt(sim.t) - 30) / 48);
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(255,196,228,${0.3 + fast * 0.25})`;
      const more = Math.ceil(side / W);
      for (const l of STREAKS) {
        ctx.lineWidth = l.wide;
        ctx.beginPath();
        for (let i = -more; i <= more; i++) {
          const y = ((sim.fallen * l.pace + l.from + (i + more) * 71) % 190) - 30;
          ctx.moveTo(l.x + i * W, y);
          ctx.lineTo(l.x + i * W, y - 7 - fast * 17);
        }
        ctx.stroke();
      }

      for (let i = Math.max(0, sim.next - 2); i < sim.next + 5 && i < gates.length; i++) {
        const y = sim.gateY(i);
        if (y > -10 && y < H + 10) drawGate(gates[i]!, y);
      }
      sky.front(ctx, side, sim.fallen);

      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]!;
        r.life -= dt * 2.4;
        if (r.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.min(1, r.life * 3);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 1.9 * r.life;
        ctx.beginPath();
        ctx.ellipse(r.x, ORB_Y, r.w * 0.35 + (1 - r.life) * r.w * 0.8, 3 + (1 - r.life) * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!sim.over) {
        ctx.lineJoin = "round";
        ctx.lineCap = "butt";
        ctx.beginPath();
        for (const p of trail) ctx.lineTo(p.x, ORB_Y + sim.fallen - p.at);
        for (const r of RIBBON) {
          ctx.globalAlpha = r.alpha;
          ctx.strokeStyle = r.stroke;
          ctx.lineWidth = r.width;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const hot = Math.min(5, clean);
        sunglow(ctx, sim.x, ORB_Y, ORB_R * (4.6 + hot * 0.45 + pulse), "#ffb63c", 0.9);
        // Rays, once you keep hitting the middle.
        if (clean >= 3) {
          ctx.save();
          ctx.translate(sim.x, ORB_Y);
          ctx.rotate(now / 900);
          ctx.fillStyle = "#ffe9a0";
          for (let i = 0; i < 10; i++) {
            ctx.rotate(Math.PI / 5);
            const reach = ORB_R * (1.9 + (i % 2) * 0.45);
            ctx.beginPath();
            ctx.moveTo(-0.4, -ORB_R * 1.35);
            ctx.lineTo(0, -reach);
            ctx.lineTo(0.4, -ORB_R * 1.35);
            ctx.fill();
          }
          ctx.restore();
        }
        orb(ctx, sim.x, ORB_Y, ORB_R * (1.06 + pulse * 0.22), GOLD);
        if (Math.random() < dt * (10 + hot * 7)) fx.burst(sim.x, ORB_Y + 3, 1, ["#ffe27a", "#ffb02e"], { speed: 9, size: 0.7, up: -26, decay: 1.5 });
      }
      pulse = Math.max(0, pulse - dt * 4.5);

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0 || rings.length > 0 || shake.t > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [gates]);

  // Steering: pointer anywhere around the field, or arrow keys.
  useEffect(() => {
    const keys = new Set<string>();
    const onDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      keys.add(e.key);
      const sim = simRef.current;
      if (sim) sim.target = e.key === "ArrowLeft" ? 0 : W;
    };
    const onUp = (e: KeyboardEvent) => {
      keys.delete(e.key);
      const sim = simRef.current;
      if (!sim) return;
      if (keys.has("ArrowLeft")) sim.target = 0;
      else if (keys.has("ArrowRight")) sim.target = W;
      else sim.target = sim.x;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  const steer = (e: React.PointerEvent) => {
    const sim = simRef.current;
    if (sim && fieldRef.current) sim.target = toWorld(e, fieldRef.current, W, H).x;
  };

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = roundsRef.current;
      onFinish({
        score: all.reduce((sum, r) => sum + r.points, 0),
        rounds: all.length ? all : [{ points: 0, quality: 0 }],
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1700);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={a.game}>
      <GameHud
        round={passed}
        label="Gates"
        prompt={over ? <span className={a.bad}>Crashed</span> : streak >= 2 ? <span className={a.good}>Clean ×{streak}</span> : passed === 0 ? "Steer through the gaps" : "Aim for the gold"}
        score={score}
      />
      <div className={`${a.room} ${s.room}`} onPointerDown={steer} onPointerMove={steer}>
        <div ref={worldRef} className={`${k.stage} ${a.field} ${a.world} ${s.shaft}`}>
          {(settled === land ? [land] : [settled, land]).map((n) => (
            <span key={n} className={s.sky} data-land={n} onAnimationEnd={() => setSettled(n)} aria-hidden />
          ))}
          <div ref={fieldRef} className={a.inner} data-testid="drift-field">
            <canvas ref={canvasRef} className={`${a.canvas} ${a.wide}`} aria-label="Drift field. Move your finger or mouse left and right to steer." />
          </div>
          <span className={s.heat} data-on={(streak >= 5 && !over) || undefined} aria-hidden />
          {milestone && !over && (
            <div key={milestone.n} className={a.banner}>
              <b>{milestone.gates} gates!</b>
              <small>Faster now</small>
            </div>
          )}
        </div>
      </div>
      <p className={k.hint}>
        Move your finger or mouse to steer. Through the gold middle of a gap you get double.<span className={k.keys}> On a keyboard: ← →.</span>
      </p>
    </div>
  );
}
