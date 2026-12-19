"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createGates, DriftSim, GATE_H, H, ORB_R, ORB_Y, speedAt, W } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Drift.module.css";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hue: number;
}

export function DriftGame({ seed, onFinish }: GameViewProps) {
  const gates = useMemo(() => createGates(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<DriftSim | null>(null);
  const roundsRef = useRef<RoundOutcome[]>([]);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(0);
  const [pop, setPop] = useState<{ n: number; text: string; clean: boolean } | null>(null);
  const [milestone, setMilestone] = useState<{ n: number; gates: number } | null>(null);
  const [streak, setStreak] = useState(0);
  const [over, setOver] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new DriftSim(gates);
    simRef.current = sim;
    gameStart.current = performance.now();
    const trail: { x: number }[] = [];
    const sparks: Spark[] = [];
    let shake = 0;
    // Juice: a light ring where each gate was passed, a run of clean passes that warms the orb to gold, and a flash every 10 gates.
    const rings: { x: number; y: number; life: number; hue: number; w: number }[] = [];
    let clean = 0;
    let flash = 0;
    let raf = 0;
    let last = performance.now();
    let total = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const burst = (x: number, y: number, n: number, hue: number, speed = 40) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random());
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, life: 1, hue });
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (const e of sim.step(dt)) {
        if (e.kind === "pass") {
          total += e.points;
          roundsRef.current.push({ points: e.points, quality: e.clean ? 1 : 0.6 });
          setScore(total);
          setPassed(sim.next);
          clean = e.clean ? clean + 1 : 0;
          setStreak(clean);
          if (e.clean) setPop({ n: now, text: clean >= 3 ? `Clean ×${clean}` : "Clean +20", clean: true });
          if (e.clean) sfx.coin();
          else sfx.hit(sim.next);
          rings.push({ x: e.gate.cx, y: ORB_Y, life: 1, hue: e.clean ? (clean >= 5 ? 42 : 150) : 285, w: e.gate.gap });
          if (sim.next % 10 === 0) {
            flash = 1;
            sfx.levelUp();
            setMilestone({ n: now, gates: sim.next });
          }
          burst(e.gate.cx, ORB_Y, e.clean ? 16 : 8, e.clean ? 150 : 285, e.clean ? 55 : 35);
        } else {
          burst(sim.x, ORB_Y, 40, 15, 80);
          burst(sim.x, ORB_Y, 18, 42, 120);
          rings.push({ x: sim.x, y: ORB_Y, life: 1, hue: 0, w: 30 });
          clean = 0;
          setStreak(0);
          shake = 1;
          sfx.thud();
          setOver(true);
        }
      }
      // Exposed for automated playtests.
      canvas.dataset.gap = String(gates[sim.next]?.cx.toFixed(1) ?? "");
      trail.push({ x: sim.x });
      if (trail.length > 14) trail.shift();

      // Draw, in field units.
      const sx = canvas.width / W;
      const sy = canvas.height / H;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * 14 * shake, (Math.random() - 0.5) * 14 * shake);
        shake = Math.max(0, shake - dt * 2.2);
      }
      ctx.scale(sx, sy);

      // Speed lines.
      const fast = Math.min(1, (speedAt(sim.t) - 30) / 48);
      ctx.strokeStyle = `rgba(255,255,255,${0.05 + fast * 0.07})`;
      ctx.lineWidth = 0.4;
      for (let i = 0; i < 9; i++) {
        const x = 6 + i * 11;
        const off = (sim.fallen * 1.6 + i * 37) % (H + 30);
        ctx.beginPath();
        ctx.moveTo(x, off - 30);
        ctx.lineTo(x, off - 18 + fast * 10);
        ctx.stroke();
      }

      // Gates.
      for (let i = Math.max(0, sim.next - 2); i < sim.next + 5 && i < gates.length; i++) {
        const g = gates[i]!;
        const y = sim.gateY(i);
        if (y < -10 || y > H + 10) continue;
        const left = g.cx - g.gap / 2;
        const right = g.cx + g.gap / 2;
        const done = i < sim.next;
        const hue = 285 - Math.min(120, i * 2);
        ctx.shadowColor = `hsla(${hue}, 90%, 65%, ${done ? 0.2 : 0.8})`;
        ctx.shadowBlur = done ? 0 : 10;
        ctx.fillStyle = done ? "rgba(255,255,255,0.08)" : `hsl(${hue}, 70%, 62%)`;
        roundRect(ctx, -2, y, left + 2, GATE_H, 1.6);
        roundRect(ctx, right, y, W - right + 2, GATE_H, 1.6);
        ctx.shadowBlur = 0;
        // Gap markers.
        if (!done) {
          ctx.fillStyle = "rgba(255,255,255,0.9)";
          ctx.fillRect(left - 0.6, y, 0.6, GATE_H);
          ctx.fillRect(right, y, 0.6, GATE_H);
        }
      }

      // Pass rings.
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]!;
        r.life -= dt * 2.4;
        if (r.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        const k = 1 - r.life;
        ctx.strokeStyle = `hsla(${r.hue}, 90%, 70%, ${r.life * 0.8})`;
        ctx.lineWidth = 0.8 * r.life + 0.2;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.w * 0.35 + k * r.w * 0.6, 3 + k * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (flash > 0) {
        ctx.fillStyle = `rgba(255, 214, 120, ${flash * 0.16})`;
        ctx.fillRect(-4, -4, W + 8, H + 8);
        flash = Math.max(0, flash - dt * 2);
      }

      // Trail and light.
      if (!sim.over) {
        trail.forEach((p, k) => {
          const a = k / trail.length;
          ctx.fillStyle = clean >= 5 ? `rgba(255, 190, 80, ${a * 0.4})` : `rgba(255, 220, 140, ${a * 0.25})`;
          ctx.beginPath();
          ctx.arc(p.x, ORB_Y + (trail.length - k) * 1.3, ORB_R * a, 0, Math.PI * 2);
          ctx.fill();
        });
        const glowR = ORB_R * (3.2 + Math.min(5, clean) * 0.35);
        const grd = ctx.createRadialGradient(sim.x, ORB_Y, 0, sim.x, ORB_Y, glowR);
        grd.addColorStop(0, "rgba(255,240,200,0.55)");
        grd.addColorStop(1, "rgba(255,200,120,0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(sim.x, ORB_Y, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff6dc";
        ctx.beginPath();
        ctx.arc(sim.x, ORB_Y, ORB_R, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparks.
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]!;
        p.life -= dt * 1.6;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 60 * dt;
        ctx.fillStyle = `hsla(${p.hue}, 90%, 68%, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 0.9 * p.life + 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!sim.over || sparks.length || rings.length || shake > 0) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [gates]);

  // Steering: pointer anywhere over the field, or arrow keys.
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
    const r = canvasRef.current?.getBoundingClientRect();
    if (!sim || !r) return;
    sim.target = ((e.clientX - r.left) / r.width) * W;
  };

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = roundsRef.current;
      onFinish({
        score: all.reduce((a, r) => a + r.points, 0),
        rounds: all.length ? all : [{ points: 0, quality: 0 }],
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1700);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={s.game}>
      <GameHud round={passed} label="Gates" prompt={over ? <span className={s.bad}>Crashed</span> : passed === 0 ? "Steer through the gaps" : "Faster now…"} score={score} timer={null} />
      <div className={s.field} data-over={over || undefined}>
        <canvas
          ref={canvasRef}
          className={s.canvas}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            steer(e);
          }}
          onPointerMove={steer}
          data-testid="drift-field"
          aria-label="Drift field. Move your finger or mouse left and right to steer."
        />
        {streak >= 3 && !over && (
          <span className={s.streak} data-hot={streak >= 5 || undefined} aria-hidden>
            Clean ×{streak}
          </span>
        )}
        {milestone && (
          <span key={milestone.n} className={s.milestone}>
            {milestone.gates} gates!
          </span>
        )}
        {pop && (
          <span key={pop.n} className={s.pop} data-hot={streak >= 5 || undefined}>
            {pop.text}
          </span>
        )}
      </div>
      <p className={s.hint}>Move your finger or mouse to steer (or ← →). Through the middle of a gap: Clean, double points.</p>
    </div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  if (w <= 0) return;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2));
  ctx.fill();
}
