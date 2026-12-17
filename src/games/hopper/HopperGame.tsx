"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { createCourse, GROUND, HopperSim, PX, scoreHopper, SIZE, VH, VW } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Hopper.module.css";

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function HopperGame({ seed, onFinish }: GameViewProps) {
  const course = useMemo(() => createCourse(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<HopperSim | null>(null);
  const [score, setScore] = useState(0);
  const [meters, setMeters] = useState(0);
  const [over, setOver] = useState<null | "gap" | "spike">(null);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new HopperSim({ ...course, coins: course.coins.map((c) => ({ ...c })) });
    simRef.current = sim;
    gameStart.current = performance.now();
    const bits: Bit[] = [];
    let raf = 0;
    let last = performance.now();
    let spin = 0;
    let squash = 0;
    let lastShown = -1;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const burst = (x: number, y: number, n: number, color: string, sp = 40) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = sp * (0.3 + Math.random());
        bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 1, color });
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (const e of sim.step(dt)) {
        if (e.kind === "coin") {
          burst(e.coin.x - sim.d, e.coin.y, 8, "#f0d77a", 30);
          sfx.coin();
        }
        if (e.kind === "land") {
          squash = 1;
          burst(PX + SIZE / 2, GROUND, 5, "#8a8f9c", 20);
          sfx.place();
        }
        if (e.kind === "crash") {
          burst(PX + SIZE / 2, Math.min(VH - 4, sim.y + SIZE / 2), 40, "#e08fb0", 70);
          setOver(e.why);
          sfx.thud();
        }
      }
      const shown = scoreHopper(sim.d, sim.coins);
      if (shown !== lastShown) {
        lastShown = shown;
        setScore(shown);
        setMeters(Math.floor(sim.d / 10));
      }
      canvas.dataset.grounded = sim.grounded ? "1" : "0";

      const sc = canvas.width / VW;
      // On tall screens the extra height becomes sky: keep the ground at the bottom.
      const top = canvas.height / sc - VH;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sc, 0, 0, sc, 0, top * sc);

      // Parallax: far stars, near hills.
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      for (let i = 0; i < 26; i++) {
        const x = (((i * 47.3 - sim.d * 0.08) % VW) + VW) % VW;
        ctx.fillRect(x, (i * 13.7) % 46, 0.5, 0.5);
      }
      ctx.fillStyle = "rgba(224,143,176,0.06)";
      ctx.beginPath();
      ctx.moveTo(0, VH);
      for (let x = 0; x <= VW; x += 4) ctx.lineTo(x, 52 + Math.sin((x + sim.d * 0.3) / 22) * 6 + Math.sin((x + sim.d * 0.3) / 9) * 2);
      ctx.lineTo(VW, VH);
      ctx.fill();

      // Platforms.
      for (const p of sim.course.platforms) {
        const x0 = p.x0 - sim.d;
        const x1 = p.x1 - sim.d;
        if (x1 < -5) continue;
        if (x0 > VW + 5) break;
        const g = ctx.createLinearGradient(0, GROUND, 0, VH);
        g.addColorStop(0, "#2a2c35");
        g.addColorStop(1, "#15161b");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x0, GROUND, x1 - x0, VH - GROUND + 4, [2, 2, 0, 0]);
        ctx.fill();
        ctx.fillStyle = "#e08fb0";
        ctx.fillRect(x0, GROUND, x1 - x0, 0.9);
      }
      // Spikes.
      for (const sp of sim.course.spikes) {
        const x = sp.x - sim.d;
        if (x < -10) continue;
        if (x > VW + 10) break;
        ctx.fillStyle = "#e5675f";
        ctx.shadowColor = "rgba(229,103,95,0.7)";
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.moveTo(x, GROUND);
        ctx.lineTo(x + sp.w / 2, GROUND - 8);
        ctx.lineTo(x + sp.w, GROUND);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      // Coins.
      for (const c of sim.course.coins) {
        if (c.taken) continue;
        const x = c.x - sim.d;
        if (x < -5) continue;
        if (x > VW + 5) break;
        const w = Math.abs(Math.cos(now / 220 + c.x));
        ctx.fillStyle = "#f0d77a";
        ctx.beginPath();
        ctx.ellipse(x, c.y, 2.2 * Math.max(0.25, w), 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Runner.
      if (!sim.over) {
        spin = sim.grounded ? 0 : spin + dt * (sim.jumps === 2 ? 14 : 9);
        squash = Math.max(0, squash - dt * 6);
        ctx.save();
        ctx.translate(PX + SIZE / 2, sim.y + SIZE / 2);
        ctx.rotate(sim.grounded ? 0 : spin);
        ctx.scale(1 + squash * 0.18, 1 - squash * 0.18);
        ctx.shadowColor = "rgba(255,225,240,0.8)";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "#fff4fa";
        ctx.beginPath();
        ctx.roundRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE, 1.6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#1a1a20";
        ctx.fillRect(0.6, -1.6, 1.3, 1.3);
        ctx.restore();
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]!;
        b.life -= dt * 1.7;
        if (b.life <= 0) {
          bits.splice(i, 1);
          continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 120 * dt;
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, 1.1, 1.1);
        ctx.globalAlpha = 1;
      }
      if (!sim.over || bits.length) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [course]);

  const hop = () => {
    const ev = simRef.current?.jump() ?? [];
    for (const e of ev) if (e.kind === "jump") sfx.jump(e.double);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        if (!e.repeat) hop();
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
      const pts = scoreHopper(sim.d, sim.coins);
      onFinish({ score: pts, rounds: [{ points: pts, quality: Math.min(1, sim.d / 6000) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={s.game}>
      <GameHud round={meters} label="Metres" prompt={over ? <span className={s.bad}>{over === "spike" ? "Spiked" : "Fell"}</span> : meters < 8 ? "Tap to jump" : "Faster now…"} score={score} timer={null} />
      <div className={s.field} data-over={over || undefined}>
        <canvas
          ref={canvasRef}
          className={s.canvas}
          data-testid="hopper-field"
          onPointerDown={(e) => {
            e.preventDefault();
            hop();
          }}
          aria-label="Hopper. Tap to jump, tap again in the air to jump twice."
        />
      </div>
      <p className={s.hint}>Tap (or Space) to jump. Tap again in mid-air for a second jump. 1 point per 10 metres, 10 per coin.</p>
    </div>
  );
}
