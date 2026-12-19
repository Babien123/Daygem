"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, GEM_COLORS, Particles, Shake } from "@/games/kit/arcade";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { CoilSim, type Dir, DV, G, STREAK_WINDOW } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

const S = 100 / G;
const KEYS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };

export function CoilGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<CoilSim | null>(null);
  const roundsRef = useRef<RoundOutcome[]>([]);
  const [score, setScore] = useState(0);
  const [eaten, setEaten] = useState(0);
  const [streak, setStreak] = useState(0);
  const [over, setOver] = useState(false);
  const [started, setStarted] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  /** The snake waits for your first swipe or key. */
  const go = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new CoilSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    let raf = 0;
    let last = performance.now();
    let pulse = 0;
    let dying = -1;
    const stopFit = fitCanvas(canvas);

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (const e of go.current ? sim.step(dt) : []) {
        const cx = e.kind === "eat" || e.kind === "dead" ? e.at.x * S + S / 2 : 0;
        const cy = e.kind === "eat" || e.kind === "dead" ? e.at.y * S + S / 2 : 0;
        if (e.kind === "eat") {
          fx.burst(cx, cy, e.golden ? 26 : 14, e.golden ? ["#f3cf6a", "#ffffff"] : [GEM_COLORS[sim.eaten % 6]!, "#ffffff"], { speed: e.golden ? 60 : 40, shape: 1, size: 1.2 });
          if (e.golden) fx.ring(cx, cy, 20, "#f3cf6a", 50, 0.9);
          floats.add(cx, cy - 3, `+${e.points}`, e.golden ? "#f3cf6a" : "#ffffff", e.golden ? 6 : 4.5);
          shake.add(e.golden ? 0.35 : 0.12);
          pulse = 1;
          roundsRef.current.push({ points: e.points, quality: Math.min(1, 0.4 + e.streak / 10) });
          sfx.correct(Math.min(6, e.streak - 1));
          setScore(sim.score);
          setEaten(sim.eaten);
          setStreak(e.streak);
        } else if (e.kind === "golden") {
          sfx.sparkle();
          fx.ring(e.at.x * S + S / 2, e.at.y * S + S / 2, 16, "#f3cf6a", 30, 0.7);
        } else if (e.kind === "turn") {
          sfx.blip(0.2);
        } else if (e.kind === "dead") {
          shake.add(0.8);
          sfx.thud();
          dying = 0;
          setOver(true);
        }
      }
      if (sim.sinceEat > STREAK_WINDOW && sim.streak) setStreak(0);
      const head = sim.body[0]!;
      canvas.dataset.head = `${head.x},${head.y}`;
      canvas.dataset.gem = `${sim.gem.x},${sim.gem.y}`;
      canvas.dataset.dir = sim.dir;

      const sc = canvas.width / 100;
      const [ox, oy] = shake.offset(dt, 1.8);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sc, 0, 0, sc, ox * sc, oy * sc);

      // Floor: soft dots and a faint checker.
      for (let y = 0; y < G; y++)
        for (let x = 0; x < G; x++) {
          if ((x + y) % 2) {
            ctx.fillStyle = "rgba(255,255,255,0.018)";
            ctx.fillRect(x * S, y * S, S, S);
          }
        }
      ctx.strokeStyle = "rgba(164,151,255,0.25)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(0.25, 0.25, 99.5, 99.5);

      // Gems.
      const gp = 1 + Math.sin(now / 180) * 0.08;
      const gx = sim.gem.x * S + S / 2;
      const gy = sim.gem.y * S + S / 2;
      const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, S * 1.6);
      halo.addColorStop(0, "rgba(164,151,255,0.4)");
      halo.addColorStop(1, "rgba(164,151,255,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(gx - S * 2, gy - S * 2, S * 4, S * 4);
      drawGem(ctx, gx, gy, S * 0.52 * gp, GEM_COLORS[sim.eaten % 6]!, Math.sin(now / 400) * 0.2);
      if (sim.golden) {
        const k = sim.golden;
        const blink = k.ttl < 2 ? Math.floor(now / 120) % 2 : 1;
        if (blink) {
          ctx.shadowColor = "#f3cf6a";
          ctx.shadowBlur = 10;
          drawGem(ctx, k.x * S + S / 2, k.y * S + S / 2, S * 0.5 * gp, "#f3cf6a", now / 500);
          ctx.shadowBlur = 0;
        }
        // Timer ring.
        ctx.strokeStyle = "rgba(243,207,106,0.7)";
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(k.x * S + S / 2, k.y * S + S / 2, S * 0.75, -Math.PI / 2, -Math.PI / 2 + (k.ttl / 6) * Math.PI * 2);
        ctx.stroke();
      }

      // Body: each segment eases toward the cell ahead of it.
      const p = sim.over ? 0 : sim.progress;
      const nd = sim.queue[0] ?? sim.dir;
      const pts: { x: number; y: number }[] = sim.body.map((c, i) => {
        if (i === 0) return { x: (c.x + DV[nd][0] * p) * S + S / 2, y: (c.y + DV[nd][1] * p) * S + S / 2 };
        const ahead = sim.body[i - 1]!;
        const isTail = i === sim.body.length - 1 && sim.grow === 0;
        const f = isTail ? p : p;
        return { x: (c.x + (ahead.x - c.x) * f) * S + S / 2, y: (c.y + (ahead.y - c.y) * f) * S + S / 2 };
      });
      if (dying >= 0) dying += dt * 30;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const n = pts.length;
      for (let i = n - 1; i >= 1; i--) {
        if (dying >= 0 && i < dying) continue;
        const t = i / Math.max(1, n - 1);
        const w = S * (0.78 - t * 0.28) * (1 + pulse * 0.15 * (1 - t));
        ctx.strokeStyle = `hsl(${255 - t * 95}, 85%, ${72 - t * 14}%)`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(pts[i]!.x, pts[i]!.y);
        ctx.lineTo(pts[i - 1]!.x, pts[i - 1]!.y);
        ctx.stroke();
      }
      if (dying >= 0) {
        const k = Math.floor(dying);
        if (k < n && Math.random() < 0.9) fx.burst(pts[Math.min(n - 1, k)]!.x, pts[Math.min(n - 1, k)]!.y, 3, ["#a497ff", "#5fd0b0"], { speed: 30, size: 0.9 });
      }
      // Head with a glow and eyes.
      if (dying < 0) {
        const h = pts[0]!;
        ctx.shadowColor = "rgba(190,180,255,0.9)";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#d9d2ff";
        ctx.beginPath();
        ctx.arc(h.x, h.y, S * 0.46 * (1 + pulse * 0.2), 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        const [dx, dy] = DV[nd];
        ctx.fillStyle = "#14121c";
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(h.x + dx * S * 0.16 - dy * side * S * 0.2, h.y + dy * S * 0.16 + dx * side * S * 0.2, S * 0.09, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      pulse = Math.max(0, pulse - dt * 4);
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (!sim.over || fx.count || dying < n) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopFit();
    };
  }, [seed]);

  const turn = (d: Dir) => {
    simRef.current?.turn(d);
    go.current = true;
    setStarted(true);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEYS[e.key];
      if (!d) return;
      e.preventDefault();
      turn(d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = roundsRef.current;
      onFinish({ score: simRef.current?.score ?? 0, rounds: all.length ? all : [{ points: 0, quality: 0 }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1700);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={a.game}>
      <GameHud round={eaten} label="Gems" prompt={over ? <span className={a.bad}>Crashed</span> : streak >= 2 ? <span className={a.good}>Streak ×{streak}</span> : "Swipe to steer"} score={score} timer={null} />
      <div
        className={`${a.field} ${a.square}`}
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const st = swipe.current;
          if (!st) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
          turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => (swipe.current = null)}
        onPointerCancel={() => (swipe.current = null)}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="coil-field" aria-label="Coil board. Swipe or use the arrow keys to steer." />
        {!started && !over && <span className={a.tapHint}>Swipe or use the arrow keys</span>}
      </div>
      <p className={a.hint}>Swipe to turn. Quick gems build a streak; golden gems vanish after six seconds.</p>
    </div>
  );
}
