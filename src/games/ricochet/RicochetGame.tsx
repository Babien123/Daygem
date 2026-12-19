"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, GEM_COLORS, Particles, Shake } from "@/games/kit/arcade";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { BALL_R, BRICK_H, BRICK_W, H, LIVES, PADDLE_H, PADDLE_Y, type PowerKind, RicochetSim, W } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Ricochet.module.css";

const POWER_STYLE: Record<PowerKind, { color: string; label: string }> = {
  multi: { color: "#72b0f5", label: "3" },
  wide: { color: "#5fd0b0", label: "↔" },
  slow: { color: "#f3cf6a", label: "◷" },
  life: { color: "#f08fb8", label: "♥" },
};

export function RicochetGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<RicochetSim | null>(null);
  const roundsRef = useRef<RoundOutcome[]>([]);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(LIVES);
  const [combo, setCombo] = useState(0);
  const [banner, setBanner] = useState<{ n: number; text: string; sub?: string } | null>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new RicochetSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const trails = new Map<number, { x: number; y: number }[]>();
    let paddleSquash = 0;
    let flash = 0;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let levelScore = 0;
    const stopFit = fitCanvas(canvas);
    setBanner({ n: performance.now(), text: "Level 1" });

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      t += dt;
      for (const e of sim.step(dt)) {
        if (e.kind === "brick") {
          const k = e.brick;
          const col = GEM_COLORS[k.color]!;
          const cx = k.x + BRICK_W / 2;
          const cy = k.y + BRICK_H / 2;
          if (e.broke) {
            fx.burst(cx, cy, 14, [col, "#ffffff", col], { speed: 55, size: 1.1, gravity: 90, shape: 1, decay: 1.3 });
            floats.add(cx, cy, `+${e.points}`, e.combo >= 6 ? "#f3cf6a" : "#ffffff", e.combo >= 6 ? 6 : 4.6);
            shake.add(0.12 + Math.min(0.2, e.combo * 0.02));
            sfx.correct(Math.min(6, Math.floor(e.combo / 2)));
            levelScore += e.points;
            setCombo(e.combo);
          } else {
            fx.burst(cx, cy, 5, "#ffffff", { speed: 25, size: 0.7 });
            sfx.hit(0);
          }
          setScore(sim.score);
        } else if (e.kind === "paddle") {
          paddleSquash = 1;
          sfx.place();
          fx.burst(e.x, PADDLE_Y, 6, "#c9b8ff", { speed: 24, size: 0.7, up: 10 });
          setCombo(0);
        } else if (e.kind === "stone") {
          sfx.thud();
          fx.burst(e.x, e.y, 4, "#8a8f9c", { speed: 20, size: 0.6 });
        } else if (e.kind === "power") {
          sfx.sparkle();
          const st = POWER_STYLE[e.power.kind];
          fx.ring(e.power.x, PADDLE_Y, 18, st.color, 50, 0.9);
          floats.add(e.power.x, PADDLE_Y - 8, e.power.kind === "multi" ? "Multiball!" : e.power.kind === "wide" ? "Wide paddle" : e.power.kind === "slow" ? "Slow ball" : "+1 ball", st.color, 5);
          setLives(sim.lives);
        } else if (e.kind === "lost") {
          setLives(e.livesLeft);
          setCombo(0);
          const f = fieldRef.current;
          if (f) {
            f.removeAttribute("data-lost");
            void f.offsetWidth;
            f.setAttribute("data-lost", "");
          }
          shake.add(0.6);
          sfx.thud();
        } else if (e.kind === "level") {
          roundsRef.current.push({ points: levelScore + e.bonus, quality: Math.min(1, 0.5 + sim.lives / 6) });
          levelScore = 0;
          flash = 1;
          setScore(sim.score);
          sfx.solved();
          for (let k = 0; k < 5; k++) fx.ring(W / 2, H / 2, 28, GEM_COLORS[k]!, 40 + k * 18, 1.2);
          setBanner({ n: now, text: `Level ${e.level} clear`, sub: `+${e.bonus} bonus` });
          window.setTimeout(() => {
            setLevel(e.level + 1);
            setBanner({ n: performance.now(), text: `Level ${e.level + 1}` });
          }, 1500);
        } else if (e.kind === "over") {
          if (levelScore) roundsRef.current.push({ points: levelScore, quality: 0.3 });
          setOver(true);
        }
      }
      const lowest = sim.balls[0];
      canvas.dataset.ball = lowest ? `${lowest.x.toFixed(1)},${lowest.y.toFixed(1)}` : "";
      canvas.dataset.bricks = String(sim.breakable);

      const sc = canvas.width / W;
      const [ox, oy] = shake.offset(dt, 1.6);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sc, 0, 0, canvas.height / H, ox * sc, oy * sc);

      // Backdrop grid.
      ctx.strokeStyle = "rgba(255,255,255,0.03)";
      ctx.lineWidth = 0.3;
      for (let x = 10; x < W; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      // Bricks.
      for (const k of sim.bricks) {
        const base = k.kind === "stone" ? "#3d414b" : GEM_COLORS[k.color]!;
        ctx.fillStyle = base;
        if (k.kind === "power") {
          ctx.shadowColor = "#ffffff";
          ctx.shadowBlur = 6 + Math.sin(t * 6) * 3;
        }
        ctx.beginPath();
        ctx.roundRect(k.x, k.y, BRICK_W, BRICK_H, 1.2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Sheen.
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.beginPath();
        ctx.roundRect(k.x + 0.6, k.y + 0.5, BRICK_W - 1.2, 1.2, 0.6);
        ctx.fill();
        if (k.kind === "tough") {
          // Armoured: a darker coat with a bright rim until the first hit cracks it.
          if (k.hp > 1) {
            ctx.fillStyle = "rgba(12,10,20,0.45)";
            ctx.beginPath();
            ctx.roundRect(k.x, k.y, BRICK_W, BRICK_H, 1.2);
            ctx.fill();
          }
          ctx.strokeStyle = k.hp === 1 ? "rgba(20,18,28,0.75)" : "rgba(255,255,255,0.75)";
          ctx.lineWidth = 0.35;
          ctx.strokeRect(k.x + 0.4, k.y + 0.4, BRICK_W - 0.8, BRICK_H - 0.8);
          if (k.hp === 1) {
            ctx.beginPath();
            ctx.moveTo(k.x + 3, k.y + 0.5);
            ctx.lineTo(k.x + 5, k.y + 2.4);
            ctx.lineTo(k.x + 4, k.y + 4);
            ctx.moveTo(k.x + 5, k.y + 2.4);
            ctx.lineTo(k.x + 7.5, k.y + 3);
            ctx.stroke();
          }
        }
        if (k.kind === "stone") {
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.fillRect(k.x + 2, k.y + BRICK_H - 1.4, BRICK_W - 4, 0.8);
        }
        if (k.kind === "power") drawGem(ctx, k.x + BRICK_W / 2, k.y + BRICK_H / 2 + 0.3, 1.6, "#ffffff", 0);
      }

      // Power-ups.
      for (const p of sim.powers) {
        const st = POWER_STYLE[p.kind];
        ctx.shadowColor = st.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.roundRect(p.x - 4, p.y - 2.4, 8, 4.8, 2.4);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#14121c";
        ctx.font = "800 3.6px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(st.label, p.x, p.y + 0.2);
      }

      // Balls with trails.
      sim.balls.forEach((b, i) => {
        const tr = trails.get(i) ?? [];
        tr.push({ x: b.x, y: b.y });
        if (tr.length > 9) tr.shift();
        trails.set(i, tr);
        tr.forEach((p, k) => {
          const a = k / tr.length;
          ctx.fillStyle = sim.slow > 0 ? `rgba(243, 207, 106, ${a * 0.35})` : `rgba(200, 190, 255, ${a * 0.32})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, BALL_R * a, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.shadowColor = "rgba(220,210,255,0.95)";
        ctx.shadowBlur = 9;
        ctx.fillStyle = "#f6f3ff";
        ctx.beginPath();
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });
      for (const k of [...trails.keys()]) if (k >= sim.balls.length) trails.delete(k);

      // Paddle.
      paddleSquash = Math.max(0, paddleSquash - dt * 6);
      const pw = sim.paddleW * (1 + paddleSquash * 0.08);
      const ph = PADDLE_H * (1 - paddleSquash * 0.3);
      const pg = ctx.createLinearGradient(0, PADDLE_Y, 0, PADDLE_Y + ph);
      pg.addColorStop(0, sim.wide > 0 ? "#a6f0da" : "#d6c9ff");
      pg.addColorStop(1, sim.wide > 0 ? "#3fae8d" : "#8b7cf6");
      ctx.fillStyle = pg;
      ctx.shadowColor = sim.wide > 0 ? "rgba(95,208,176,0.8)" : "rgba(139,124,246,0.75)";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.roundRect(sim.paddle - pw / 2, PADDLE_Y, pw, ph, ph / 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      if (sim.wide > 0 && sim.wide < 2.5 && Math.floor(t * 8) % 2) {
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 0.4;
        ctx.stroke();
      }

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (flash > 0) {
        flash = Math.max(0, flash - dt * 2.2);
        ctx.fillStyle = `rgba(255,255,255,${flash * 0.25})`;
        ctx.fillRect(-5, -5, W + 10, H + 10);
      }
      if (!sim.over || fx.count) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopFit();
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
        score: simRef.current?.score ?? all.reduce((a, r) => a + r.points, 0),
        rounds: all.length ? all : [{ points: 0, quality: 0 }],
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const mult = Math.min(8, 1 + Math.floor(combo / 3));
  return (
    <div className={s.game}>
      <GameHud
        round={level}
        label="Level"
        prompt={over ? <span className={s.bad}>Game over</span> : mult >= 2 ? <span className={s.streak}>Combo ×{mult}</span> : "Break every gem brick"}
        score={score}
        timer={null}
      />
      <div className={s.lives} role="img" aria-label={`${lives} balls left`}>
        {Array.from({ length: Math.max(LIVES, lives) }, (_, k) => (
          <span key={k} className={s.life} data-on={k < lives} />
        ))}
      </div>
      <div className={s.field} ref={fieldRef}>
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
        {banner && (
          <span key={banner.n} className={s.banner}>
            <b>{banner.text}</b>
            {banner.sub && <small>{banner.sub}</small>}
          </span>
        )}
      </div>
      <p className={s.hint}>Move to steer (or ← →). Hit with the paddle&apos;s edge to send the ball wide.</p>
    </div>
  );
}
