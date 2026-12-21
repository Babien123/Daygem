"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, GEM_COLORS, Particles, Shake } from "@/games/kit/arcade";
import { hurtFlash, runLoop, toWorld } from "@/games/kit/arcade-loop";
import type { GameViewProps } from "@/platform/types";
import { BounceSim, BR, DURATION, GEM_R, H, LIVES, MAX_LEN, MIN_LEN, PAD_LIFE, pilot, THORN_R, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

/** Plain gems never use gold, so a gold gem always stands out. */
const PLAIN = GEM_COLORS.filter((c) => c !== "#f3cf6a");

const CHAIN_WORDS = ["", "", "Double", "Triple", "Quad"];

export function BounceGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<BounceSim | null>(null);
  const drawRef = useRef<{ x1: number; y1: number; x2: number; y2: number; id: number } | null>(null);
  const [score, setScore] = useState(0);
  const [gems, setGems] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [over, setOver] = useState<null | "time" | "lives">(null);
  const [started, setStarted] = useState(false);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new BounceSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const trail: { x: number; y: number }[] = [];
    const stopFit = fitCanvas(canvas);
    let squash = 0;
    let red = 0;
    let wasStarted = false;
    const dots: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < 46; i++) dots.push({ x: ((i * 37) % 97) + 1.5, y: ((i * 61) % 137) + 1.5, s: ((i * 13) % 7) / 7 });

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "bounce") {
          squash = 1;
          const { pad: p } = e;
          for (let k = 0; k <= 6; k++) {
            const t = k / 6;
            fx.burst(p.x1 + (p.x2 - p.x1) * t, p.y1 + (p.y2 - p.y1) * t, 2, ["#c9c1ff", "#ffffff"], { speed: 34, shape: 1, gravity: 120, size: 0.8, decay: 1.3 });
          }
          shake.add(0.12);
          sfx.pop();
        } else if (e.kind === "wall") {
          fx.burst(e.x, e.y, 4, "#8f86c9", { speed: 20, size: 0.5 });
          sfx.tap();
        } else if (e.kind === "gem") {
          const col = e.gold ? "#f3cf6a" : PLAIN[e.chain % PLAIN.length]!;
          fx.burst(e.x, e.y, e.gold ? 24 : 12 + e.chain * 4, [col, "#ffffff"], { speed: 50 + e.chain * 8, shape: 1 });
          if (e.chain >= 2) fx.ring(e.x, e.y, 10 + e.chain * 3, col, 45, 0.6);
          floats.add(e.x, e.y - 6, `+${e.points}`, e.gold ? "#f3cf6a" : "#ffffff", 4.4 + Math.min(3, e.chain) * 0.7);
          if (e.gold || e.chain >= 3) sfx.sparkle();
          else sfx.coin();
          if (e.chain >= 2) setBanner({ k: now, text: `${CHAIN_WORDS[Math.min(4, e.chain)]} chain`, sub: `x${Math.min(4, e.chain)} points` });
          setGems(sim.gemsTaken);
        } else if (e.kind === "thorn" || e.kind === "drop") {
          if (e.kind === "thorn") fx.burst(e.x, e.y, 26, ["#ef6b6b", "#ffffff"], { speed: 60, shape: 1, gravity: 50 });
          else fx.burst(e.x, H - 2, 20, ["#ef6b6b", "#f4f1ff"], { speed: 50, up: 40, gravity: 90, size: 0.9 });
          shake.add(0.7);
          red = 1;
          sfx.wrong();
          hurtFlash(fieldRef.current);
          setLives(sim.lives);
          trail.length = 0;
        } else if (e.kind === "respawn") {
          fx.ring(sim.x, sim.y, 14, "#d8d0ff", 30, 0.5);
          sfx.tap();
        } else if (e.kind === "over") {
          setOver(e.reason);
          if (e.reason === "time") sfx.timeUp();
        }
      }
      if (sim.started !== wasStarted) {
        wasStarted = sim.started;
        setStarted(true);
      }
      setScore(sim.score);
      canvas.dataset.ball = `${sim.x.toFixed(1)},${sim.y.toFixed(1)},${sim.vx.toFixed(0)},${sim.vy.toFixed(0)}`;
      canvas.dataset.pilot = String(pilot(sim) ?? "");
      canvas.dataset.lives = String(sim.lives);

      if (sim.live) trail.push({ x: sim.x, y: sim.y });
      if (trail.length > 12) trail.shift();
      squash = Math.max(0, squash - dt * 5);

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, "#17142a");
      bg.addColorStop(0.7, "#0c0b14");
      bg.addColorStop(1, "#1d0f16");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);

      for (const d of dots) {
        ctx.globalAlpha = 0.18 + 0.15 * Math.sin(now / 900 + d.s * 6);
        ctx.fillStyle = "#c9c1ff";
        ctx.fillRect(d.x, d.y, 0.45, 0.45);
      }
      ctx.globalAlpha = 1;
      // The void at the bottom.
      const vg = ctx.createLinearGradient(0, H - 16, 0, H);
      vg.addColorStop(0, "rgba(239,107,107,0)");
      vg.addColorStop(1, "rgba(239,107,107,0.22)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, H - 16, W, 16);

      // Thorns.
      for (const th of sim.thornsNow()) {
        const age = sim.t - th.t0;
        const fade = Math.min(1, age / 0.6, (th.t1 - sim.t) / 0.6);
        const arming = age < 0.6;
        ctx.save();
        ctx.translate(th.x, th.y);
        ctx.rotate(now / 1400);
        ctx.globalAlpha = arming ? 0.35 + 0.35 * Math.sin(now / 40) : fade;
        ctx.shadowColor = "#ef6b6b";
        ctx.shadowBlur = 8;
        for (let k = 0; k < 6; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.fillStyle = k % 2 ? "#b8463e" : "#ef6b6b";
          ctx.beginPath();
          ctx.moveTo(-THORN_R * 0.4, 0);
          ctx.lineTo(0, -THORN_R * 1.35);
          ctx.lineTo(THORN_R * 0.4, 0);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#3a1c1f";
        ctx.beginPath();
        ctx.arc(0, 0, THORN_R * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Gems.
      for (const g of sim.gems) {
        const pop = Math.min(1, g.age / 0.25);
        const s = (1 - Math.pow(1 - pop, 3)) * (g.gold ? 1.2 : 1);
        const col = g.gold ? "#f3cf6a" : PLAIN[g.id % PLAIN.length]!;
        const bob = Math.sin(now / 420 + g.id) * 0.8;
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(g.x, g.y + bob, GEM_R * 2 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        drawGem(ctx, g.x, g.y + bob, GEM_R * s, col);
        ctx.shadowBlur = 0;
      }

      // Pads: crystal bars that fade and blink before they go.
      for (const p of sim.pads) {
        const left = PAD_LIFE - p.age;
        const alpha = left < 0.7 ? 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now / 45)) : Math.min(1, p.age / 0.08);
        ctx.globalAlpha = alpha;
        ctx.lineCap = "round";
        ctx.shadowColor = "#a497ff";
        ctx.shadowBlur = 10;
        ctx.strokeStyle = "#a497ff";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p.x1, p.y1);
        ctx.lineTo(p.x2, p.y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#f4f1ff";
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // The stroke being drawn.
      const d = drawRef.current;
      if (d) {
        let dx = d.x2 - d.x1;
        let dy = d.y2 - d.y1;
        const len = Math.hypot(dx, dy);
        if (len > MAX_LEN) {
          dx *= MAX_LEN / len;
          dy *= MAX_LEN / len;
        }
        ctx.globalAlpha = len < MIN_LEN ? 0.3 : 0.7;
        ctx.setLineDash([1.6, 1.4]);
        ctx.strokeStyle = "#d8d0ff";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(d.x1, d.y1);
        ctx.lineTo(d.x1 + dx, d.y1 + dy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // Ball.
      for (let i = 0; i < trail.length; i++) {
        const t = trail[i]!;
        ctx.globalAlpha = (i / trail.length) * 0.3;
        ctx.fillStyle = "#c9c1ff";
        ctx.beginPath();
        ctx.arc(t.x, t.y, BR * (0.3 + (i / trail.length) * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const waiting = sim.wait > 0 || !sim.started;
      const r = BR * (waiting ? 1 + 0.12 * Math.sin(now / 160) : 1);
      ctx.save();
      ctx.translate(sim.x, sim.y);
      const ang = Math.atan2(sim.vy, sim.vx);
      ctx.rotate(ang);
      ctx.scale(1 + squash * 0.35, 1 - squash * 0.3);
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#f4f1ff";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#a497ff";
      ctx.beginPath();
      ctx.arc(sim.x - 0.7, sim.y - 0.7, BR * 0.38, 0, Math.PI * 2);
      ctx.fill();
      if (sim.wait > 0) {
        ctx.strokeStyle = "rgba(216,208,255,0.6)";
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(sim.x, sim.y, BR + 2, -Math.PI / 2, -Math.PI / 2 + (1 - sim.wait / 0.9) * Math.PI * 2);
        ctx.stroke();
      }

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (red > 0) {
        red = Math.max(0, red - dt * 3);
        ctx.fillStyle = `rgba(239,107,107,${red * 0.2})`;
        ctx.fillRect(0, 0, W, H);
      }
      return !sim.over || fx.count > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [seed]);

  const commit = (x1: number, y1: number, x2: number, y2: number) => {
    const sim = simRef.current;
    if (!sim || sim.over) return;
    if (sim.addPad(x1, y1, x2, y2)) sfx.place();
  };

  useEffect(() => {
    const keys: Record<string, -1 | 0 | 1> = { ArrowLeft: -1, a: -1, A: -1, ArrowUp: 0, w: 0, W: 0, " ": 0, ArrowDown: 0, s: 0, S: 0, ArrowRight: 1, d: 1, D: 1 };
    const down = (e: KeyboardEvent) => {
      const dir = keys[e.key];
      if (dir === undefined) return;
      e.preventDefault();
      if (e.repeat) return;
      const sim = simRef.current;
      if (sim && !sim.over && sim.keyPad(dir)) sfx.place();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      onFinish({ score: sim.score, rounds: [{ points: sim.score, quality: Math.min(1, sim.gemsTaken / 40) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1400);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const world = (e: React.PointerEvent) => toWorld(e, e.currentTarget, W, H);
  return (
    <div className={a.game} data-testid="bounce">
      <GameHud
        round={gems}
        label="Gems"
        prompt={over === "time" ? <span className={a.good}>Time!</span> : over ? <span className={a.bad}>Out of lives</span> : started ? "Keep it up" : "Draw a line under the ball"}
        score={score}
        timer={started ? { key: "run", ms: DURATION * 1000 } : null}
      />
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
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          const p = world(e);
          drawRef.current = { x1: p.x, y1: p.y, x2: p.x, y2: p.y, id: e.pointerId };
        }}
        onPointerMove={(e) => {
          const d = drawRef.current;
          if (!d || d.id !== e.pointerId) return;
          const p = world(e);
          d.x2 = p.x;
          d.y2 = p.y;
          // A long stroke commits as soon as it reaches full length, so fast swipes feel instant.
          if (Math.hypot(d.x2 - d.x1, d.y2 - d.y1) >= MAX_LEN) {
            drawRef.current = null;
            commit(d.x1, d.y1, d.x2, d.y2);
          }
        }}
        onPointerUp={(e) => {
          const d = drawRef.current;
          if (!d || d.id !== e.pointerId) return;
          drawRef.current = null;
          const p = world(e);
          commit(d.x1, d.y1, p.x, p.y);
        }}
        onPointerCancel={() => (drawRef.current = null)}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="bounce-field" aria-label="Bounce. Draw short lines for the ball to bounce off and steer it into gems." />
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {!started && !over && <span className={a.tapHint}>Swipe a line under the ball</span>}
      </div>
      <p className={a.hint}>Tap for a flat pad, swipe to angle it. Keys: ← ↑ → put a pad under the ball.</p>
    </div>
  );
}
