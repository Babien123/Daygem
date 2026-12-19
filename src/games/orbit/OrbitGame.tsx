"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { CX, CY, createObjects, LANES, OrbitSim, scoreOrbit, SLOT, SPARK_POINTS } from "./logic";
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
  const [chain, setChain] = useState(0);
  const hopAt = useRef(-1e9);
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
    // Juice: floating +10s, a shock ring every lap, hop whooshes, "Close!" for a last-moment dodge and spark chains.
    const floats: { x: number; y: number; life: number; text: string; hue: number }[] = [];
    const waves: { r: number; life: number; hue: number }[] = [];
    let prevA = 0;
    let lastSpark = -1e9;
    let chainN = 0;
    let flare = 0;
    let hopSeen = hopAt.current;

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
          chainN = now - lastSpark < 1400 ? chainN + 1 : 1;
          lastSpark = now;
          setChain(chainN);
          floats.push({ x, y: y - 3, life: 1, text: chainN >= 3 ? `+${SPARK_POINTS} ×${chainN}` : `+${SPARK_POINTS}`, hue: chainN >= 3 ? 42 : 50 });
          sfx.hit(sim.sparks);
          setScore(scoreOrbit(sim.sparks, sim.laps));
        } else if (e.kind === "lap") {
          setLaps(e.laps);
          setScore(scoreOrbit(sim.sparks, sim.laps));
          setPop({ n: now, text: `Lap ${e.laps} +25` });
          waves.push({ r: 14, life: 1, hue: 330 });
          flare = 1;
          sfx.levelUp();
        } else {
          const [x, y] = polar(sim.radius, sim.a);
          burst(x, y, 44, 0, 70);
          burst(x, y, 16, 330, 110);
          waves.push({ r: sim.radius, life: 1, hue: 0 });
          chainN = 0;
          setChain(0);
          shake = 1;
          sfx.thud();
          setOver(true);
        }
      }
      if (hopAt.current !== hopSeen) {
        hopSeen = hopAt.current;
        const [hx, hy] = polar(sim.radius, sim.a);
        burst(hx, hy, 5, 300, 22);
      }
      if (!sim.over) {
        const other = (1 - sim.effectiveLane) as 0 | 1;
        for (let k = Math.floor(prevA / SLOT); k <= Math.floor(sim.a / SLOT) + 1; k++) {
          const ang = k * SLOT;
          if (ang <= prevA || ang > sim.a) continue;
          if (sim.objs.some((o) => o.slot === k && o.kind === "block" && o.lane === other) && now - hopAt.current < 280) {
            const [nx, ny] = polar(LANES[other], ang);
            burst(nx, ny, 8, 200, 34);
            floats.push({ x: nx, y: ny - 3, life: 1, text: "Close!", hue: 200 });
          }
        }
      }
      prevA = sim.a;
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
      const pulse = 1 + Math.sin(now / 260) * 0.04 + flare * 0.5;
      flare = Math.max(0, flare - dt * 2.5);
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

      // Lap progress: a thin arc on the rim that fills towards the next lap.
      if (!sim.over) {
        const lapT = (sim.a % (Math.PI * 2)) / (Math.PI * 2);
        ctx.strokeStyle = "rgba(240, 160, 200, 0.55)";
        ctx.lineWidth = 0.9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(CX, CY, 46, -Math.PI / 2, -Math.PI / 2 + lapT * Math.PI * 2);
        ctx.stroke();
        ctx.lineCap = "butt";
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]!;
        w.life -= dt * 1.6;
        w.r += dt * 55;
        if (w.life <= 0) {
          waves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `hsla(${w.hue}, 85%, 72%, ${w.life * 0.7})`;
        ctx.lineWidth = 1.6 * w.life + 0.2;
        ctx.beginPath();
        ctx.arc(CX, CY, w.r, 0, Math.PI * 2);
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
      ctx.textAlign = "center";
      ctx.font = "700 4px system-ui, sans-serif";
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i]!;
        f.life -= dt * 1.5;
        if (f.life <= 0) {
          floats.splice(i, 1);
          continue;
        }
        f.y -= dt * 9;
        ctx.fillStyle = `hsla(${f.hue}, 95%, 78%, ${Math.min(1, f.life * 1.6)})`;
        ctx.fillText(f.text, f.x, f.y);
      }
      if (!sim.over || sparks.length || waves.length || floats.length || shake > 0) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [objs]);

  // The chain chip goes away once the gap between sparks gets too long.
  useEffect(() => {
    if (chain === 0) return;
    const id = window.setTimeout(() => setChain(0), 1400);
    return () => window.clearTimeout(id);
  }, [chain]);

  const hop = () => {
    if (!simRef.current || simRef.current.over) return;
    simRef.current.toggle();
    hopAt.current = performance.now();
    sfx.flip();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") {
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
            hop();
          }}
          aria-label="Orbit. Tap anywhere to hop between the inner and outer lane."
        />
        {chain >= 3 && !over && (
          <span className={s.chain} data-hot={chain >= 6 || undefined} aria-hidden>
            Chain ×{chain}
          </span>
        )}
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
