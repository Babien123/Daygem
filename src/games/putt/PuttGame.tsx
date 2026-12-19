"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, Particles, Shake } from "@/games/kit/arcade";
import type { GameViewProps } from "@/platform/types";
import { BALL_R, CUP_R, H, holePoints, MAX_PULL, MAX_STROKES, PuttSim, spinnerSeg, W, type Hole, type Rect } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Putt.module.css";

const verdict = (strokes: number, par: number) => {
  if (strokes === 1) return "Hole in one!";
  const d = strokes - par;
  if (strokes > MAX_STROKES) return "Picked up";
  return d <= -2 ? "Eagle!" : d === -1 ? "Birdie!" : d === 0 ? "Par" : d === 1 ? "Bogey" : `+${d}`;
};

function roundRect(ctx: CanvasRenderingContext2D, r: Rect, rad: number) {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, rad);
}

/** The static parts of a hole, drawn once per hole into an offscreen canvas. */
function paintCourse(ctx: CanvasRenderingContext2D, h: Hole, sx: number, sy: number) {
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.fillStyle = "#16241e";
  ctx.fillRect(0, 0, W, H);
  // Mowing stripes.
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? "#285a48" : "#2c6250";
    ctx.fillRect(2, 2 + i * 10, W - 4, 10);
  }
  const grain = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 90);
  grain.addColorStop(0, "rgba(255,255,255,0.05)");
  grain.addColorStop(1, "rgba(0,0,0,0.25)");
  ctx.fillStyle = grain;
  ctx.fillRect(0, 0, W, H);
  for (const r of h.sand) {
    roundRect(ctx, r, 5);
    ctx.fillStyle = "#d9c28c";
    ctx.fill();
    ctx.strokeStyle = "#b89d62";
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.fillStyle = "rgba(120,95,50,0.25)";
    for (let i = 0; i < (r.w * r.h) / 6; i++) {
      const px = r.x + 1.5 + ((i * 7.31) % (r.w - 3));
      const py = r.y + 1.5 + ((i * 3.77) % (r.h - 3));
      ctx.fillRect(px, py, 0.4, 0.4);
    }
  }
  // Tee mat.
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.roundRect(h.tee.x - 6, h.tee.y - 4, 12, 8, 2);
  ctx.fill();
  // Cup.
  ctx.fillStyle = "#0b1410";
  ctx.beginPath();
  ctx.arc(h.cup.x, h.cup.y, CUP_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 0.5;
  ctx.stroke();
  // Walls: wood rails with a light top edge.
  const rail = (ax: number, ay: number, bx: number, by: number, w: number) => {
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = w + 1;
    ctx.beginPath();
    ctx.moveTo(ax + 0.6, ay + 0.8);
    ctx.lineTo(bx + 0.6, by + 0.8);
    ctx.stroke();
    ctx.strokeStyle = "#b48b55";
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = "#e2c08a";
    ctx.lineWidth = w * 0.3;
    ctx.beginPath();
    ctx.moveTo(ax, ay - w * 0.2);
    ctx.lineTo(bx, by - w * 0.2);
    ctx.stroke();
  };
  ctx.strokeStyle = "#8a6a40";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);
  rail(1, 2, W - 1, 2, 2.4);
  rail(1, H - 2, W - 1, H - 2, 2.4);
  rail(2, 2, 2, H - 2, 2.4);
  rail(W - 2, 2, W - 2, H - 2, 2.4);
  for (const w of h.walls) rail(w.a.x, w.a.y, w.b.x, w.b.y, 2.2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export function PuttGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<PuttSim | null>(null);
  const aimRef = useRef<{ x0: number; y0: number; x: number; y: number } | null>(null);
  const [hole, setHole] = useState(0);
  const [strokes, setStrokes] = useState(0);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<{ strokes: number; par: number }[]>([]);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const [over, setOver] = useState(false);
  const [aimed, setAimed] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new PuttSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const course = document.createElement("canvas");
    let paintedFor = -1;
    let raf = 0;
    let last = performance.now();
    let sinkAt = 0;
    let wipe = 0;
    let ripple: { x: number; y: number; t: number } | null = null;
    const trail: { x: number; y: number }[] = [];
    const stopFit = fitCanvas(canvas, () => (paintedFor = -1));

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (const e of sim.step(dt)) {
        if (e.kind === "wall") {
          sfx.place();
          shake.add(Math.min(0.4, e.speed / 300));
          fx.burst(sim.ball.x, sim.ball.y, 4, "#e2c08a", { speed: 20, size: 0.6 });
        } else if (e.kind === "bumper") {
          sfx.pop();
          fx.ring(e.x, e.y, 14, "#a497ff", 40, 0.7);
          shake.add(0.2);
        } else if (e.kind === "water") {
          sfx.wrong();
          ripple = { x: e.x, y: e.y, t: now };
          floats.add(e.x, e.y - 6, "Splash +1", "#72b0f5", 5);
          trail.length = 0;
        } else if (e.kind === "lip") {
          sfx.near();
          floats.add(sim.ball.x, sim.ball.y - 6, "Lipped out", "#f3cf6a", 4.4);
        } else if (e.kind === "sink" || e.kind === "pickup") {
          const h = sim.course[e.hole]!;
          sinkAt = now;
          trail.length = 0;
          if (e.kind === "sink") {
            fx.ring(h.cup.x, h.cup.y, 26, e.strokes === 1 ? "#f3cf6a" : "#a6f0da", 50, 1);
            fx.burst(h.cup.x, h.cup.y, e.strokes === 1 ? 50 : 20, ["#f3cf6a", "#ffffff", "#5fd0b0", "#f08fb8"], { speed: 70, shape: 2, gravity: 60, up: 30 });
            if (e.strokes === 1) {
              sfx.solved();
              shake.add(0.5);
            } else sfx.correct(Math.max(0, 4 - e.strokes));
          } else sfx.timeUp();
          setBanner({ k: now, text: verdict(e.kind === "sink" ? e.strokes : MAX_STROKES + 1, h.par), sub: e.points ? `+${e.points}` : "No points" });
          setResults(sim.results.map((r) => ({ strokes: r.strokes, par: r.par })));
          setScore(sim.score);
        }
      }
      if (sim.sinking && now - sinkAt > 1700) {
        const evs = sim.nextHole();
        if (evs.some((e) => e.kind === "over")) setOver(true);
        else wipe = 1;
      }
      setStrokes(sim.strokes);
      setHole(sim.hole);
      canvas.dataset.ball = `${sim.ball.x.toFixed(1)},${sim.ball.y.toFixed(1)}`;
      canvas.dataset.cup = `${sim.current.cup.x.toFixed(1)},${sim.current.cup.y.toFixed(1)}`;
      canvas.dataset.moving = sim.moving || !!sim.sinking ? "1" : "0";

      if (paintedFor !== sim.hole || course.width !== canvas.width) {
        course.width = canvas.width;
        course.height = canvas.height;
        paintCourse(course.getContext("2d")!, sim.current, canvas.width / W, canvas.height / H);
        paintedFor = sim.hole;
      }
      const h = sim.current;
      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 1.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(course, ox * sx, oy * sy);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);

      // Water with moving ripples.
      for (const r of h.water) {
        ctx.save();
        roundRect(ctx, r, 5);
        const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        g.addColorStop(0, "#1e4f86");
        g.addColorStop(1, "#163a66");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = "rgba(160,210,255,0.25)";
        ctx.lineWidth = 0.5;
        for (let y = r.y + 3; y < r.y + r.h; y += 5) {
          ctx.beginPath();
          for (let x = r.x; x <= r.x + r.w; x += 2) {
            const yy = y + Math.sin(x / 4 + now / 500 + y) * 0.8;
            if (x === r.x) ctx.moveTo(x, yy);
            else ctx.lineTo(x, yy);
          }
          ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = "#8fc0e8";
        ctx.lineWidth = 0.7;
        roundRect(ctx, r, 5);
        ctx.stroke();
      }
      if (ripple) {
        const k = (now - ripple.t) / 900;
        if (k > 1) ripple = null;
        else {
          ctx.strokeStyle = `rgba(200,230,255,${1 - k})`;
          ctx.lineWidth = 0.6;
          for (const m of [1, 0.6]) {
            ctx.beginPath();
            ctx.arc(ripple.x, ripple.y, 2 + k * 10 * m, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      // Bumpers: glowing gem posts.
      for (const b of h.bumpers) {
        ctx.shadowColor = "#a497ff";
        ctx.shadowBlur = 10;
        const g = ctx.createRadialGradient(b.x - 1, b.y - 1, 0.5, b.x, b.y, b.r);
        g.addColorStop(0, "#d7d0ff");
        g.addColorStop(1, "#5b4fb0");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#f4f1ff";
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
      // Windmill bar.
      if (h.spinner) {
        const sg = spinnerSeg(h.spinner, sim.t);
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sg.a.x + 0.6, sg.a.y + 0.9);
        ctx.lineTo(sg.b.x + 0.6, sg.b.y + 0.9);
        ctx.stroke();
        ctx.strokeStyle = "#f08fb8";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sg.a.x, sg.a.y);
        ctx.lineTo(sg.b.x, sg.b.y);
        ctx.stroke();
        ctx.fillStyle = "#f4f1ff";
        ctx.beginPath();
        ctx.arc(h.spinner.x, h.spinner.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Flag (lifts out while the ball is close).
      const near = Math.hypot(sim.ball.x - h.cup.x, sim.ball.y - h.cup.y) < 10;
      const lift = near || sim.sinking ? 6 : 0;
      ctx.strokeStyle = "#f4f1ff";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(h.cup.x, h.cup.y - lift);
      ctx.lineTo(h.cup.x, h.cup.y - 16 - lift);
      ctx.stroke();
      const wave = Math.sin(now / 300) * 0.8;
      ctx.fillStyle = "#f08fb8";
      ctx.beginPath();
      ctx.moveTo(h.cup.x, h.cup.y - 16 - lift);
      ctx.quadraticCurveTo(h.cup.x + 4, h.cup.y - 15 - lift + wave, h.cup.x + 8, h.cup.y - 13.5 - lift);
      ctx.lineTo(h.cup.x, h.cup.y - 11 - lift);
      ctx.fill();

      // Ball trail and ball.
      if (sim.moving) {
        trail.push({ ...sim.ball });
        if (trail.length > 14) trail.shift();
      } else if (trail.length) trail.shift();
      for (let i = 0; i < trail.length; i++) {
        ctx.fillStyle = `rgba(255,255,255,${(i / trail.length) * 0.25})`;
        ctx.beginPath();
        ctx.arc(trail[i]!.x, trail[i]!.y, BALL_R * (0.4 + (0.6 * i) / trail.length), 0, Math.PI * 2);
        ctx.fill();
      }
      const sinkK = sim.sinking ? Math.min(1, (now - sinkAt) / 250) : 0;
      if (sinkK < 1) {
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(sim.ball.x + 0.7, sim.ball.y + 1, BALL_R, BALL_R * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        const g = ctx.createRadialGradient(sim.ball.x - 0.6, sim.ball.y - 0.7, 0.2, sim.ball.x, sim.ball.y, BALL_R);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, "#cfd3dc");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sim.ball.x, sim.ball.y, BALL_R * (1 - sinkK * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      // Aim: dotted line in the shot direction plus a power ring.
      const aim = aimRef.current;
      if (aim && !sim.moving && !sim.sinking) {
        const dx = aim.x0 - aim.x;
        const dy = aim.y0 - aim.y;
        const len = Math.hypot(dx, dy);
        if (len > 1.5) {
          const p = Math.min(1, len / MAX_PULL);
          const col = p < 0.5 ? "#a6f0da" : p < 0.85 ? "#f3cf6a" : "#ef8a6b";
          const ux = dx / len;
          const uy = dy / len;
          const reach = 8 + p * 34;
          ctx.fillStyle = col;
          for (let d = 4; d < reach; d += 2.6) {
            ctx.globalAlpha = 1 - d / (reach + 6);
            ctx.beginPath();
            ctx.arc(sim.ball.x + ux * d, sim.ball.y + uy * d, 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.strokeStyle = col;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(sim.ball.x, sim.ball.y, BALL_R + 1.6, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
          ctx.stroke();
          // Pull band behind the ball.
          ctx.strokeStyle = "rgba(255,255,255,0.25)";
          ctx.lineWidth = 0.5;
          ctx.setLineDash([1, 1]);
          ctx.beginPath();
          ctx.moveTo(sim.ball.x, sim.ball.y);
          ctx.lineTo(sim.ball.x - ux * Math.min(len, MAX_PULL) * 0.5, sim.ball.y - uy * Math.min(len, MAX_PULL) * 0.5);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (wipe > 0) {
        wipe = Math.max(0, wipe - dt * 2.2);
        ctx.fillStyle = `rgba(10,14,12,${wipe})`;
        ctx.fillRect(0, 0, W, H);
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
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      onFinish({
        score: sim.score,
        rounds: sim.results.map((r) => ({ points: r.points, quality: r.points / 300 })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const toField = (e: React.PointerEvent) => {
    const r = fieldRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const sim = simRef.current;
  const cur = sim?.course[hole];
  return (
    <div className={a.game}>
      <GameHud round={Math.min(6, hole + 1)} rounds={6} label="Hole" prompt={over ? "Course done" : cur ? `${cur.name} · par ${cur.par}` : "Putt"} score={score} timer={null} />
      <div className={s.dots} aria-label="Scorecard">
        {Array.from({ length: 6 }, (_, i) => {
          const r = results[i];
          const state = r ? (r.strokes === 1 ? "ace" : r.strokes < r.par ? "good" : r.strokes === r.par ? "ok" : "bad") : i === hole ? "now" : "todo";
          return (
            <span key={i} className={s.dot} data-state={state} title={r ? `${r.strokes} strokes, ${holePoints(r.strokes)} points` : undefined}>
              {r ? (r.strokes > MAX_STROKES ? "–" : r.strokes) : i + 1}
            </span>
          );
        })}
      </div>
      <div
        ref={fieldRef}
        className={a.field}
        onPointerDown={(e) => {
          e.preventDefault();
          const sm = simRef.current;
          if (!sm || sm.moving || sm.sinking || sm.over) return;
          try {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          const p = toField(e);
          aimRef.current = { x0: p.x, y0: p.y, x: p.x, y: p.y };
        }}
        onPointerMove={(e) => {
          const aim = aimRef.current;
          if (!aim) return;
          const p = toField(e);
          aim.x = p.x;
          aim.y = p.y;
        }}
        onPointerUp={() => {
          const aim = aimRef.current;
          aimRef.current = null;
          const sm = simRef.current;
          if (!aim || !sm) return;
          if (sm.shoot(aim.x0 - aim.x, aim.y0 - aim.y)) {
            sfx.hit(Math.min(5, Math.floor(Math.hypot(aim.x0 - aim.x, aim.y0 - aim.y) / 7)));
            setAimed(true);
          }
        }}
        onPointerCancel={() => (aimRef.current = null)}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="putt-field" aria-label="Putt. Pull back from anywhere and let go to putt." />
        {!over && cur && (
          <div className={s.card} aria-live="polite">
            <b>Stroke {strokes + (sim?.moving ? 0 : 1)}</b>
            <span>Par {cur.par}</span>
          </div>
        )}
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {!aimed && <span className={a.tapHint}>Press, pull back, let go</span>}
      </div>
      <p className={a.hint}>Pull back like a slingshot. Longer pull, harder putt.</p>
    </div>
  );
}
