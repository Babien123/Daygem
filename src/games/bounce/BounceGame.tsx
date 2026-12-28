"use client";

import { useEffect, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, gem, glow, orb, Particles, Shake, spikes } from "@/games/kit/arcade";
import { hurtFlash, runLoop, toWorld } from "@/games/kit/arcade-loop";
import { Scene } from "@/games/kit/Scene";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { Garden } from "./Garden";
import { BounceSim, BR, DURATION, GEM_R, H, LIVES, MAX_LEN, MIN_LEN, PAD_LIFE, pilot, THORN_R, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Bounce.module.css";

/** Plain gems never use gold, so a gold gem always stands out. */
const PLAIN = [HUES.pink, HUES.violet, HUES.ice, HUES.orange, HUES.orchid];
const GOLD = HUES.gold;

const CHAIN_WORDS = ["", "", "Double", "Triple", "Quad"];

/** Some of the mushrooms round the field give a little when the ball bounces, others the next time. All of them at once made slow computers skip frames. */
function bop(world: HTMLElement | null, turn: number) {
  if (!world || world.clientWidth < world.clientHeight || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  world.querySelectorAll("[data-bop]").forEach((el, i) => {
    if (i % 4 !== turn % 4) return;
    el.animate([{ transform: "none" }, { transform: "scale(1.07, 0.9)", offset: 0.25 }, { transform: "scale(0.97, 1.05)", offset: 0.6 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
  });
}

export function BounceGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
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
    let bounces = 0;
    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "bounce") {
          squash = 1;
          const { pad: p } = e;
          for (let i = 0; i <= 6; i++) {
            const t = i / 6;
            fx.burst(p.x1 + (p.x2 - p.x1) * t, p.y1 + (p.y2 - p.y1) * t, 3, [HUES.ice.a, "#d9f3ff", "#ffffff"], { speed: 40, shape: 1, gravity: 130, size: 1.1, decay: 1.2 });
          }
          shake.add(0.12);
          bop(worldRef.current, bounces++);
          sfx.pop();
        } else if (e.kind === "wall") {
          fx.burst(e.x, e.y, 6, ["#ffe9a6", GOLD.a], { speed: 24, size: 0.7 });
          sfx.tap();
        } else if (e.kind === "gem") {
          const col = e.gold ? GOLD.a : PLAIN[e.chain % PLAIN.length]!.a;
          fx.burst(e.x, e.y, e.gold ? 28 : 14 + e.chain * 4, [col, "#ffffff"], { speed: 56 + e.chain * 8, shape: 1, size: 1.3 });
          fx.ring(e.x, e.y, 10 + e.chain * 4, col, 46 + e.chain * 5, 0.8);
          floats.add(e.x, e.y - 6, `+${e.points}`, e.gold ? "#ffe27a" : "#ffffff", 5.6 + Math.min(3, e.chain) * 0.9);
          if (e.gold || e.chain >= 3) sfx.sparkle();
          else sfx.coin();
          if (e.chain >= 2) setBanner({ k: now, text: `${CHAIN_WORDS[Math.min(4, e.chain)]} chain`, sub: `x${Math.min(4, e.chain)} points` });
          setGems(sim.gemsTaken);
        } else if (e.kind === "thorn" || e.kind === "drop") {
          if (e.kind === "thorn") fx.burst(e.x, e.y, 30, [HUES.ruby.a, "#ffffff"], { speed: 64, shape: 1, gravity: 50, size: 1.3 });
          else fx.burst(e.x, H - 2, 26, [HUES.ruby.a, GOLD.a, "#ffffff"], { speed: 56, up: 46, gravity: 90, size: 1.2 });
          shake.add(0.7);
          red = 1;
          sfx.wrong();
          hurtFlash(worldRef.current);
          setLives(sim.lives);
          trail.length = 0;
        } else if (e.kind === "respawn") {
          fx.ring(sim.x, sim.y, 16, GOLD.a, 34, 0.8);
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
      // The room behind is HTML; the canvas holds only what moves.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);

      // What you must not fall into: hot, and in solid colours (a red mist over the green would be brown).
      const lava = (lift: number, slide: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-4, H + 4);
        for (let x = -4; x <= W + 4; x += 3) ctx.lineTo(x, H - lift + Math.sin(x / 8.5 + slide) * 0.9 + Math.sin(x / 3.9 - slide * 1.6) * 0.35);
        ctx.lineTo(W + 4, H + 4);
        ctx.fill();
      };
      glow(ctx, W / 2, H + 6, 46, "#ffb04a", 0.4 + 0.08 * Math.sin(now / 500));
      lava(6.1, now / 800, "#ffc44d");
      lava(5.1, now / 800, "#ff5a5f");
      lava(2.7, 2 - now / 620, "#d8234f");

      for (const th of sim.thornsNow()) {
        const age = sim.t - th.t0;
        // Half there for its first moments: it can't hurt you yet.
        ctx.globalAlpha = age < 0.6 ? 0.35 + 0.35 * Math.sin(now / 40) : Math.max(0, Math.min(1, (th.t1 - sim.t) / 0.6));
        glow(ctx, th.x, th.y, THORN_R * 2.8, HUES.ruby.a, 0.6);
        spikes(ctx, th.x, th.y, THORN_R * 1.4, HUES.ruby, now / 1400);
      }
      ctx.globalAlpha = 1;

      for (const g of sim.gems) {
        const pop = Math.min(1, g.age / 0.25);
        const size = (1 - Math.pow(1 - pop, 3)) * (g.gold ? 1.55 : 1.25) * GEM_R;
        const hue = g.gold ? GOLD : PLAIN[g.id % PLAIN.length]!;
        const y = g.y + Math.sin(now / 420 + g.id) * 0.9;
        glow(ctx, g.x, y, size * 2.5, hue.a, 0.55 + 0.15 * Math.sin(now / 300 + g.id));
        gem(ctx, g.x, y, size, hue, Math.sin(now / 700 + g.id * 2) * 0.12);
      }

      // Pads: bars of ice that fade and blink before they go.
      const bar = (x1: number, y1: number, x2: number, y2: number) => {
        const line = (color: string, width: number, lift: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(x1, y1 + lift);
          ctx.lineTo(x2, y2 + lift);
          ctx.stroke();
        };
        ctx.lineCap = "round";
        line(HUES.ice.lo, 3, 0.8);
        line(HUES.ice.b, 3, 0);
        line(HUES.ice.a, 2.2, -0.2);
        line("#e6f8ff", 0.7, -0.7);
      };
      for (const p of sim.pads) {
        const left = PAD_LIFE - p.age;
        ctx.globalAlpha = left < 0.7 ? 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now / 45)) : Math.min(1, p.age / 0.08);
        glow(ctx, (p.x1 + p.x2) / 2, (p.y1 + p.y2) / 2, 16, HUES.ice.a, 0.55);
        bar(p.x1, p.y1, p.x2, p.y2);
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
        ctx.globalAlpha = len < MIN_LEN ? 0.4 : 0.9;
        ctx.setLineDash([2, 2.2]);
        ctx.strokeStyle = "#ffffff";
        ctx.lineCap = "round";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(d.x1, d.y1);
        ctx.lineTo(d.x1 + dx, d.y1 + dy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // The ball and the light it drags behind it.
      for (let i = 0; i < trail.length; i++) {
        const p = trail[i]!;
        const f = i / trail.length;
        ctx.globalAlpha = f * 0.6;
        ctx.fillStyle = GOLD.a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, BR * (0.25 + f * 0.75), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const waiting = sim.wait > 0 || !sim.started;
      const r = BR * 1.25 * (waiting ? 1 + 0.12 * Math.sin(now / 160) : 1);
      glow(ctx, sim.x, sim.y, r * 4.4, "#ffc845", 0.85);
      ctx.save();
      ctx.translate(sim.x, sim.y);
      const ang = Math.atan2(sim.vy, sim.vx);
      ctx.rotate(ang);
      ctx.scale(1 + squash * 0.35, 1 - squash * 0.3);
      ctx.rotate(-ang);
      orb(ctx, 0, 0, r, GOLD);
      ctx.restore();
      if (sim.wait > 0) {
        ctx.strokeStyle = "#ffe27a";
        ctx.lineWidth = 0.9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(sim.x, sim.y, BR + 3, -Math.PI / 2, -Math.PI / 2 + (1 - sim.wait / 0.9) * Math.PI * 2);
        ctx.stroke();
      }

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (red > 0) {
        red = Math.max(0, red - dt * 3);
        ctx.fillStyle = `rgba(255,50,85,${red * 0.35})`;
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
        lives={{ left: lives, total: LIVES }}
      />
      <div className={a.room}>
        <div ref={worldRef} className={`${k.stage} ${a.field} ${a.world} ${s.garden}`}>
          <Garden side="left" />
          <Garden side="right" />
          <div
            className={`${a.inner} ${s.board}`}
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
            <Scene kind="hills" />
            <canvas ref={canvasRef} className={a.canvas} data-testid="bounce-field" aria-label="Bounce. Draw short lines for the ball to bounce off and steer it into gems." />
            {banner && (
              <div key={banner.k} className={a.banner}>
                <b>{banner.text}</b>
                <small>{banner.sub}</small>
              </div>
            )}
            {!started && !over && <span className={a.tapHint}>Swipe a line under the ball</span>}
          </div>
        </div>
      </div>
      <p className={k.hint}>
        Tap for a flat pad, swipe to angle it.<span className={k.keys}> Keys: ← ↑ → put a pad under the ball.</span>
      </p>
    </div>
  );
}
