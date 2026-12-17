"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BALL_R, H, LIVES, PADDLE_H, PADDLE_W, PADDLE_Y, RicochetSim, W } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Ricochet.module.css";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hue: number;
}

export function RicochetGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<RicochetSim | null>(null);
  const roundsRef = useRef<RoundOutcome[]>([]);
  const [score, setScore] = useState(0);
  const [gems, setGems] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [streak, setStreak] = useState(0);
  const [pop, setPop] = useState<{ n: number; text: string; x: number; y: number } | null>(null);
  const [lostFlash, setLostFlash] = useState(0);
  const [over, setOver] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new RicochetSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const sparks: Spark[] = [];
    const trail: { x: number; y: number }[] = [];
    let paddleSquash = 0;
    let raf = 0;
    let last = performance.now();
    let total = 0;
    let t = 0;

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
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue });
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      t += dt;
      for (const e of sim.step(dt)) {
        if (e.kind === "gem") {
          total += e.points;
          roundsRef.current.push({ points: e.points, quality: Math.min(1, 0.5 + e.streak / 10) });
          setScore(total);
          setGems(sim.gems);
          setStreak(e.streak);
          burst(e.gem.x, e.gem.y, 22, 170 + ((sim.gems * 37) % 160), 50);
          setPop({ n: now, text: `+${e.points}`, x: e.gem.x, y: e.gem.y });
          sfx.correct(Math.min(5, e.streak));
        } else if (e.kind === "paddle") {
          paddleSquash = 1;
          sfx.place();
          burst(sim.bx, PADDLE_Y, 5, 280, 22);
        } else if (e.kind === "lost") {
          setLives(e.livesLeft);
          setStreak(0);
          setLostFlash(now);
          sfx.thud();
          if (e.livesLeft <= 0) setOver(true);
        }
      }
      canvas.dataset.ball = `${sim.bx.toFixed(1)},${sim.gem.x.toFixed(1)},${sim.gem.y.toFixed(1)}`;
      trail.push({ x: sim.bx, y: sim.by });
      if (trail.length > 10) trail.shift();

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(sx, sy);

      // Grid.
      ctx.strokeStyle = "rgba(255,255,255,0.035)";
      ctx.lineWidth = 0.3;
      for (let x = 10; x < W; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      // Gem: a rotating diamond with a pulsing halo.
      const g = sim.gem;
      const pulse = 1 + Math.sin(t * 5) * 0.12;
      const hue = 170 + ((sim.gems * 37) % 160);
      const halo = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r * 3 * pulse);
      halo.addColorStop(0, `hsla(${hue}, 90%, 65%, 0.45)`);
      halo.addColorStop(1, `hsla(${hue}, 90%, 65%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r * 3 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(t * 1.4);
      ctx.fillStyle = `hsl(${hue}, 85%, 66%)`;
      ctx.beginPath();
      ctx.moveTo(0, -g.r);
      ctx.lineTo(g.r * 0.8, 0);
      ctx.lineTo(0, g.r);
      ctx.lineTo(-g.r * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.moveTo(0, -g.r);
      ctx.lineTo(g.r * 0.35, -g.r * 0.2);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Ball trail and ball.
      if (!sim.over) {
        trail.forEach((p, k) => {
          const a = k / trail.length;
          ctx.fillStyle = `rgba(200, 190, 255, ${a * 0.3})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, BALL_R * a, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.shadowColor = "rgba(220,210,255,0.9)";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "#f4f1ff";
        ctx.beginPath();
        ctx.arc(sim.bx, sim.by, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Paddle (squashes on a hit).
      paddleSquash = Math.max(0, paddleSquash - dt * 6);
      const pw = PADDLE_W * (1 + paddleSquash * 0.1);
      const ph = PADDLE_H * (1 - paddleSquash * 0.3);
      const pg = ctx.createLinearGradient(0, PADDLE_Y, 0, PADDLE_Y + ph);
      pg.addColorStop(0, "#c9b8ff");
      pg.addColorStop(1, "#8b7cf6");
      ctx.fillStyle = pg;
      ctx.shadowColor = "rgba(139,124,246,0.7)";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(sim.paddle - pw / 2, PADDLE_Y, pw, ph, ph / 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]!;
        p.life -= dt * 1.7;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 0.8 * p.life + 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!sim.over || sparks.length) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [seed]);

  useEffect(() => {
    let dir = 0;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const sim = simRef.current;
      if (sim && dir) sim.movePaddle(sim.paddle + dir * 150 * ((now - last) / 1000));
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") (dir = -1), e.preventDefault();
      if (e.key === "ArrowRight") (dir = 1), e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if ((e.key === "ArrowLeft" && dir < 0) || (e.key === "ArrowRight" && dir > 0)) dir = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const steer = (e: React.PointerEvent) => {
    const sim = simRef.current;
    const r = canvasRef.current?.getBoundingClientRect();
    if (!sim || !r) return;
    sim.movePaddle(((e.clientX - r.left) / r.width) * W);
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
    }, 1500);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={s.game}>
      <GameHud
        round={gems}
        label="Gems"
        prompt={over ? <span className={s.bad}>Game over</span> : streak >= 2 ? <span className={s.streak}>{streak} in a row · next +{50 + 10 * Math.min(streak, 20)}</span> : "Bounce the ball into the gem"}
        score={score}
        timer={null}
      />
      <div className={s.lives} role="img" aria-label={`${lives} balls left`}>
        {Array.from({ length: LIVES }, (_, k) => (
          <span key={k} className={s.life} data-on={k < lives} />
        ))}
      </div>
      <div className={s.field} key={lostFlash} data-lost={lostFlash ? true : undefined}>
        <canvas
          ref={canvasRef}
          className={s.canvas}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            steer(e);
          }}
          onPointerMove={steer}
          data-testid="ricochet-field"
          aria-label="Ricochet field. Move your finger or mouse left and right to move the paddle."
        />
        {pop && (
          <span key={pop.n} className={s.pop} style={{ left: `${(pop.x / W) * 100}%`, top: `${(pop.y / H) * 100}%` }}>
            {pop.text}
          </span>
        )}
      </div>
      <p className={s.hint}>Move to steer the paddle (or ← →). Where the ball hits the paddle sets its angle: edges send it wide.</p>
    </div>
  );
}
