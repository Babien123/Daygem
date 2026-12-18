"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, GEM_COLORS, Particles, Shake } from "@/games/kit/arcade";
import type { GameViewProps } from "@/platform/types";
import { H, LIVES, ShatterSim, W, type Thing } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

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
  color: string;
  life: number;
}

const colorOf = (t: Thing) => (t.kind === "gold" ? "#f3cf6a" : GEM_COLORS[t.color % GEM_COLORS.length]!);

export function ShatterGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
    const floats = new Floaters();
    const shake = new Shake();
    const halves: Half[] = [];
    let raf = 0;
    let last = performance.now();
    let flash = 0;
    let bombFlash = 0;
    const stopFit = fitCanvas(canvas);
    const hurtFx = () => {
      const f = fieldRef.current;
      if (!f) return;
      f.removeAttribute("data-hurt");
      void f.offsetWidth;
      f.setAttribute("data-hurt", "");
    };

    const handle = (evs: ReturnType<ShatterSim["step"]>) => {
      for (const e of evs) {
        if (e.kind === "slice") {
          const o = e.thing;
          const col = colorOf(o);
          for (const side of [1, -1] as const) {
            const nx = -Math.sin(e.angle) * side;
            const ny = Math.cos(e.angle) * side;
            halves.push({ x: o.x, y: o.y, vx: o.vx * 0.5 + nx * 22, vy: Math.min(o.vy, 0) * 0.4 + ny * 22, rot: o.rot, spin: side * 4, cut: e.angle - o.rot, side, r: o.r, color: col, life: 1.2 });
          }
          fx.burst(o.x, o.y, o.kind === "gold" ? 22 : 12, [col, "#ffffff"], { speed: 55, shape: 1, gravity: 80, size: 0.9 });
          floats.add(o.x, o.y - 6, `+${e.points}`, o.kind === "gold" ? "#f3cf6a" : "#ffffff", o.kind === "gold" ? 6 : 4.6);
          if (o.kind === "gold") sfx.sparkle();
          else sfx.hit(sim.sliced % 6);
          shake.add(0.08);
        } else if (e.kind === "combo") {
          floats.add(e.x, e.y - 14, `${e.n}× combo +${e.bonus}`, "#a6f0da", 6.4);
          fx.ring(e.x, e.y, 24, "#a6f0da", 50, 0.9);
          flash = 1;
          sfx.correct(Math.min(5, e.n - 2));
          if (e.n >= 4) setBanner({ k: performance.now(), text: e.n >= 5 ? "Shattered!" : "Combo!", sub: `${e.n} gems, +${e.bonus}` });
        } else if (e.kind === "bomb") {
          const o = e.thing;
          fx.burst(o.x, o.y, 40, ["#ef6b6b", "#f3cf6a", "#ffffff", "#3a3640"], { speed: 90, shape: 0, gravity: 40, size: 1.4 });
          fx.ring(o.x, o.y, 30, "#ef6b6b", 70, 1);
          shake.add(1);
          bombFlash = 1;
          sfx.thud();
          hurtFx();
          setLives(sim.lives);
        } else if (e.kind === "drop") {
          const o = e.thing;
          fx.burst(o.x, H - 2, 10, ["#ef6b6b", colorOf(o)], { speed: 40, shape: 1, up: 30, gravity: 80 });
          floats.add(o.x, H - 12, "Missed", "#ef6b6b", 4.6);
          shake.add(0.35);
          sfx.wrong();
          hurtFx();
          setLives(sim.lives);
        } else if (e.kind === "toss") {
          sfx.whoosh();
        } else if (e.kind === "over") {
          setOver(true);
        }
      }
      setScore(sim.score);
      setSliced(sim.sliced);
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const inp = inputRef.current;
      if (inp.segs.length) {
        for (const [ax, ay, bx, by] of inp.segs) handle(sim.slice(ax, ay, bx, by));
        inp.segs.length = 0;
      }
      if (inp.up) {
        inp.up = false;
        handle(sim.endStroke());
      }
      handle(sim.step(dt));
      canvas.dataset.things = sim.things.map((t) => `${t.kind}:${t.x.toFixed(1)},${t.y.toFixed(1)}`).join(" ");

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 2.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const bg = ctx.createRadialGradient(canvas.width / 2, canvas.height * 0.9, 10, canvas.width / 2, canvas.height * 0.6, canvas.height);
      bg.addColorStop(0, "#1d1830");
      bg.addColorStop(1, "#08070d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);
      // Soft grid of facets in the backdrop.
      ctx.strokeStyle = "rgba(164,151,255,0.05)";
      ctx.lineWidth = 0.3;
      for (let i = -10; i < 20; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 10, H);
        ctx.lineTo(i * 10 + 60, 0);
        ctx.moveTo(i * 10 + 60, H);
        ctx.lineTo(i * 10, 0);
        ctx.stroke();
      }

      // Things.
      for (const o of sim.things) {
        if (o.kind === "bomb") {
          ctx.save();
          ctx.translate(o.x, o.y);
          ctx.rotate(o.rot * 0.3);
          ctx.shadowColor = "rgba(239,107,107,0.8)";
          ctx.shadowBlur = 10 + 4 * Math.sin(now / 90);
          ctx.fillStyle = "#1d1b26";
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#ef6b6b";
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.strokeStyle = "#ef6b6b";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-2.2, -2.2);
          ctx.lineTo(2.2, 2.2);
          ctx.moveTo(2.2, -2.2);
          ctx.lineTo(-2.2, 2.2);
          ctx.stroke();
          ctx.strokeStyle = "#c9b98a";
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(o.r * 0.6, -o.r * 0.7);
          ctx.quadraticCurveTo(o.r * 1.1, -o.r * 1.5, o.r * 1.5, -o.r * 1.2);
          ctx.stroke();
          ctx.restore();
          if (Math.random() < dt * 40) fx.burst(o.x + o.r * 1.5, o.y - o.r * 1.2, 1, ["#f3cf6a", "#ef8a6b"], { speed: 10, size: 0.5, decay: 3 });
        } else {
          const col = colorOf(o);
          ctx.shadowColor = col;
          ctx.shadowBlur = o.kind === "gold" ? 14 : 7;
          drawGem(ctx, o.x, o.y, o.r, col, o.rot);
          ctx.shadowBlur = 0;
        }
      }
      // Gem halves: the gem clipped on one side of the cut line.
      for (let i = halves.length - 1; i >= 0; i--) {
        const h = halves[i]!;
        h.life -= dt;
        h.vy += 90 * dt;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.rot += h.spin * dt;
        if (h.life <= 0 || h.y > H + 12) {
          halves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, h.life * 2);
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot + h.cut);
        ctx.beginPath();
        ctx.rect(-h.r * 2, h.side > 0 ? 0 : -h.r * 2, h.r * 4, h.r * 2);
        ctx.clip();
        ctx.rotate(-h.cut);
        drawGem(ctx, 0, 0, h.r, h.color, 0);
        ctx.restore();
      }
      fx.update(dt);
      fx.draw(ctx);

      // Blade trail.
      const tr = inp.trail;
      while (tr.length && now - tr[0]!.t > 160) tr.shift();
      if (tr.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const [w, col] of [[4, "rgba(164,151,255,0.28)"], [1.4, "rgba(255,255,255,0.95)"]] as const) {
          for (let k = 1; k < tr.length; k++) {
            const p = tr[k - 1]!;
            const q = tr[k]!;
            const f = k / tr.length;
            ctx.strokeStyle = col;
            ctx.lineWidth = w * f;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      floats.update(dt);
      floats.draw(ctx);
      if (flash > 0) {
        flash = Math.max(0, flash - dt * 3);
        ctx.fillStyle = `rgba(166,240,218,${flash * 0.12})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (bombFlash > 0) {
        bombFlash = Math.max(0, bombFlash - dt * 2.5);
        ctx.fillStyle = `rgba(255,240,230,${bombFlash * 0.35})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (!sim.over || fx.count || halves.length) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopFit();
    };
  }, [seed]);

  // Pointer to field units.
  const toField = (e: React.PointerEvent) => {
    const r = fieldRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const down = useRef<{ x: number; y: number } | null>(null);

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
      <GameHud round={sliced} label="Gems" prompt={over ? <span className={a.bad}>Out of lives</span> : "Swipe through the gems"} score={score} timer={null} />
      <div className={a.lives} aria-label={`${lives} lives left`}>
        {Array.from({ length: LIVES }, (_, i) => (
          <span key={i} className={a.life} data-on={i < lives} />
        ))}
      </div>
      <div
        ref={fieldRef}
        className={a.field}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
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
        onPointerUp={() => {
          down.current = null;
          inputRef.current.up = true;
        }}
        onPointerCancel={() => {
          down.current = null;
          inputRef.current.up = true;
        }}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="shatter-field" aria-label="Shatter. Swipe through gems, avoid bombs." />
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {!started && !over && <span className={a.tapHint}>Swipe through the gems</span>}
      </div>
      <p className={a.hint}>Drag across gems to cut them. Red bombs cost a life.</p>
    </div>
  );
}
