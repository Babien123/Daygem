"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { CX, CY, createObjects, LANES, OrbitSim, scoreOrbit, SLOT } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Orbit.module.css";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hue: number;
}

export function OrbitGame({ seed, onFinish }: GameViewProps) {
  const objs = useMemo(() => createObjects(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<OrbitSim | null>(null);
  const [score, setScore] = useState(0);
  const [laps, setLaps] = useState(0);
  const [pop, setPop] = useState<{ n: number; text: string } | null>(null);
  const [over, setOver] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    // Fresh copies so a replay starts with every spark back in place.
    const sim = new OrbitSim(objs.map((o) => ({ ...o })));
    simRef.current = sim;
    gameStart.current = performance.now();
    const sparks: Spark[] = [];
    const trail: [number, number][] = [];
    let raf = 0;
    let last = performance.now();
    let shake = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const burst = (x: number, y: number, n: number, hue: number, sp = 40) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = sp * (0.4 + Math.random());
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue });
      }
    };
    const polar = (r: number, a: number): [number, number] => [CX + Math.cos(a - Math.PI / 2) * r, CY + Math.sin(a - Math.PI / 2) * r];

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (const e of sim.step(dt)) {
        if (e.kind === "spark") {
          const [x, y] = polar(LANES[e.obj.lane], e.obj.slot * SLOT);
          burst(x, y, 10, 50, 30);
          sfx.hit(sim.sparks);
          setScore(scoreOrbit(sim.sparks, sim.laps));
        } else if (e.kind === "lap") {
          setLaps(e.laps);
          setScore(scoreOrbit(sim.sparks, sim.laps));
          setPop({ n: now, text: `Lap ${e.laps} +25` });
          sfx.levelUp();
        } else {
          const [x, y] = polar(sim.radius, sim.a);
          burst(x, y, 44, 0, 70);
          shake = 1;
          sfx.thud();
          setOver(true);
        }
      }
      canvas.dataset.a = sim.a.toFixed(3);
      canvas.dataset.lane = String(sim.lane);

      const sc = canvas.width / 100;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake);
        shake = Math.max(0, shake - dt * 2.4);
      }
      ctx.scale(sc, sc);

      // Core.
      const pulse = 1 + Math.sin(now / 260) * 0.04;
      const core = ctx.createRadialGradient(CX, CY, 0, CX, CY, 14 * pulse);
      core.addColorStop(0, "rgba(255,240,250,0.95)");
      core.addColorStop(0.35, "rgba(224,143,176,0.55)");
      core.addColorStop(1, "rgba(224,143,176,0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(CX, CY, 14 * pulse, 0, Math.PI * 2);
      ctx.fill();
      // Lanes.
      for (const r of LANES) {
        ctx.strokeStyle = "rgba(255,255,255,0.07)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 0.25;
        ctx.stroke();
      }

      // Objects within the next lap.
      const from = Math.floor(sim.a / SLOT) - 1;
      const to = from + Math.floor((Math.PI * 2 - 0.35) / SLOT);
      for (const o of sim.objs) {
        if (o.slot < from) continue;
        if (o.slot > to) break;
        if (o.taken) continue;
        const ang = o.slot * SLOT;
        const ahead = ang - sim.a;
        const fade = ahead > Math.PI * 1.6 ? Math.max(0, 1 - (ahead - Math.PI * 1.6) / 0.35) : 1;
        const [x, y] = polar(LANES[o.lane], ang);
        ctx.globalAlpha = fade;
        if (o.kind === "block") {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.fillStyle = "#e5675f";
          ctx.shadowColor = "rgba(229,103,95,0.8)";
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.roundRect(-3.4, -2.6, 6.8, 5.2, 1.2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = "#f0d77a";
          ctx.shadowColor = "rgba(240,215,122,0.9)";
          ctx.shadowBlur = 6;
          ctx.beginPath();
          const r = 1.6 + Math.sin(now / 180 + o.slot) * 0.25;
          for (let k = 0; k < 8; k++) {
            const a2 = (k / 8) * Math.PI * 2;
            const rr = k % 2 ? r * 0.45 : r;
            ctx.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr);
          }
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }

      // Light and trail.
      if (!sim.over) {
        const p = polar(sim.radius, sim.a);
        trail.push(p);
        if (trail.length > 16) trail.shift();
        trail.forEach(([x, y], k) => {
          const a = k / trail.length;
          ctx.fillStyle = `rgba(255,220,240,${a * 0.35})`;
          ctx.beginPath();
          ctx.arc(x, y, 2.2 * a, 0, Math.PI * 2);
          ctx.fill();
        });
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 7);
        g.addColorStop(0, "rgba(255,255,255,0.6)");
        g.addColorStop(1, "rgba(255,200,230,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(p[0], p[1], 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]!;
        p.life -= dt * 1.8;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 0.7 * p.life + 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!sim.over || sparks.length || shake > 0) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [objs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        if (!e.repeat) {
            simRef.current?.toggle();
            sfx.flip();
          }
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
      const pts = scoreOrbit(sim.sparks, sim.laps);
      onFinish({ score: pts, rounds: [{ points: pts, quality: Math.min(1, sim.laps / 15) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1700);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={s.game}>
      <GameHud round={laps} label="Laps" prompt={over ? <span className={s.bad}>Crashed</span> : laps === 0 ? "Tap to switch lanes" : "Faster now…"} score={score} timer={null} />
      <div className={s.field} data-over={over || undefined}>
        <canvas
          ref={canvasRef}
          className={s.canvas}
          data-testid="orbit-field"
          onPointerDown={(e) => {
            e.preventDefault();
            {
            simRef.current?.toggle();
            sfx.flip();
          }
          }}
          aria-label="Orbit. Tap anywhere to hop between the inner and outer lane."
        />
        {pop && (
          <span key={pop.n} className={s.pop}>
            {pop.text}
          </span>
        )}
      </div>
      <p className={s.hint}>Tap anywhere (or Space) to hop lanes. Dodge red blocks, grab gold sparks: 10 each, 25 a lap.</p>
    </div>
  );
}
