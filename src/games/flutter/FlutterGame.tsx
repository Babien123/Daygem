"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, Particles, Shake } from "@/games/kit/arcade";
import type { GameViewProps } from "@/platform/types";
import { FlutterSim, H, MR, MX, PILLAR_W, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

export function FlutterGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<FlutterSim | null>(null);
  const fxRef = useRef<Particles | null>(null);
  const flapAt = useRef(0);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(0);
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new FlutterSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    fxRef.current = fx;
    const floats = new Floaters();
    const shake = new Shake();
    let raf = 0;
    let last = performance.now();
    let scroll = 0;
    let flash = 0;
    const stopFit = fitCanvas(canvas);

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (const e of sim.step(dt)) {
        if (e.kind === "pass") {
          sfx.correct(Math.min(5, Math.floor(sim.passed / 5)));
          floats.add(MX + 6, sim.y - 8, "+10", "#ffffff", 4.4);
          if (sim.passed % 10 === 0) {
            flash = 1;
            fx.ring(MX, sim.y, 22, "#a6f0da", 50, 0.9);
            floats.add(W / 2, 30, `${sim.passed}!`, "#a6f0da", 9);
            sfx.solved();
          }
          setScore(sim.score);
          setPassed(sim.passed);
        } else if (e.kind === "gem") {
          fx.burst(e.x, e.y, 16, ["#f3cf6a", "#ffffff"], { speed: 50, shape: 1 });
          floats.add(e.x, e.y - 6, "+25", "#f3cf6a", 5);
          shake.add(0.15);
          sfx.sparkle();
          setScore(sim.score);
        } else if (e.kind === "crash") {
          fx.burst(MX, sim.y, 30, ["#f4f1ff", "#a497ff", "#a6f0da"], { speed: 70, shape: 1, gravity: 90, size: 1.1 });
          shake.add(0.9);
          sfx.thud();
          setOver(true);
        }
      }
      canvas.dataset.y = sim.y.toFixed(1);
      const nextP = sim.pillars.find((p) => p.x + PILLAR_W > MX - MR);
      canvas.dataset.gap = nextP ? sim.gapCenter(nextP).toFixed(1) : "";

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
      sky.addColorStop(0, "#151230");
      sky.addColorStop(0.6, "#0d0b1a");
      sky.addColorStop(1, "#08070e");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);
      if (sim.started && !sim.over) scroll += dt * 40;

      // Aurora bands and stars.
      ctx.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        const col = ["95,208,176", "164,151,255", "240,143,184"][k]!;
        for (const [w, al] of [[16, 0.035], [7, 0.05]] as const) {
          ctx.strokeStyle = `rgba(${col},${al})`;
          ctx.lineWidth = w;
          ctx.beginPath();
          for (let x = -4; x <= W + 4; x += 4) {
            const y = 34 + k * 16 + Math.sin((x + scroll * (0.2 + k * 0.1)) / (18 + k * 6) + now / 2000) * 7;
            if (x === -4) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      for (let i = 0; i < 30; i++) {
        const x = (((i * 37.1 - scroll * 0.15) % W) + W) % W;
        ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.25 * Math.sin(now / 500 + i)})`;
        ctx.fillRect(x, (i * 23.3) % 110, 0.5, 0.5);
      }

      // Pillars: faceted crystal.
      for (const p of sim.pillars) {
        if (p.x > W + 2 || p.x + PILLAR_W < -2) continue;
        const gy = sim.gapCenter(p);
        const top = gy - p.gapH / 2;
        const bot = gy + p.gapH / 2;
        const g = ctx.createLinearGradient(p.x, 0, p.x + PILLAR_W, 0);
        g.addColorStop(0, "#2a2548");
        g.addColorStop(0.45, p.drift ? "#7a5fb0" : "#5c52a8");
        g.addColorStop(0.55, p.drift ? "#9a7fd0" : "#7c70d0");
        g.addColorStop(1, "#231f3d");
        ctx.fillStyle = g;
        ctx.fillRect(p.x, -2, PILLAR_W, top + 2 - 5);
        ctx.fillRect(p.x, bot + 5, PILLAR_W, H - bot);
        // Pointed crystal tips.
        ctx.beginPath();
        ctx.moveTo(p.x, top - 5);
        ctx.lineTo(p.x + PILLAR_W / 2, top);
        ctx.lineTo(p.x + PILLAR_W, top - 5);
        ctx.moveTo(p.x, bot + 5);
        ctx.lineTo(p.x + PILLAR_W / 2, bot);
        ctx.lineTo(p.x + PILLAR_W, bot + 5);
        ctx.fill();
        ctx.strokeStyle = "rgba(200,190,255,0.5)";
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.moveTo(p.x + PILLAR_W * 0.5, -2);
        ctx.lineTo(p.x + PILLAR_W * 0.5, top);
        ctx.moveTo(p.x + PILLAR_W * 0.5, bot);
        ctx.lineTo(p.x + PILLAR_W * 0.5, H);
        ctx.stroke();
        if (p.gem && !p.gemTaken) {
          ctx.shadowColor = "#f3cf6a";
          ctx.shadowBlur = 8;
          drawGem(ctx, p.x + PILLAR_W / 2, gy + Math.sin(now / 250 + p.phase) * 1.2, 3, "#f3cf6a");
          ctx.shadowBlur = 0;
        }
      }
      // Ground mist.
      const mist = ctx.createLinearGradient(0, H - 16, 0, H);
      mist.addColorStop(0, "rgba(164,151,255,0)");
      mist.addColorStop(1, "rgba(164,151,255,0.25)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, H - 16, W, 16);
      ctx.fillStyle = "#a497ff";
      ctx.fillRect(0, H - 6, W, 0.5);

      // The moth: two wings that snap shut on each flap, tilt with speed.
      if (!sim.over) {
        const since = (now - flapAt.current) / 1000;
        const wing = sim.started ? Math.max(0, 1 - since * 5) : 0.5 + 0.5 * Math.sin(now / 90);
        const tilt = Math.max(-0.5, Math.min(0.9, sim.vy / 160));
        ctx.save();
        ctx.translate(MX, sim.y);
        ctx.rotate(tilt);
        for (const [side, col] of [[-1, "rgba(166,240,218,0.6)"], [1, "rgba(164,151,255,0.6)"]] as const) {
          ctx.save();
          ctx.rotate(side * (0.4 + wing * 0.9));
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(side * 1.2, -4.2, 2.6, 5.2, side * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.shadowColor = "rgba(244,241,255,0.9)";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "#f4f1ff";
        ctx.beginPath();
        ctx.moveTo(MR * 1.2, 0);
        ctx.lineTo(0, -MR * 0.9);
        ctx.lineTo(-MR * 1.1, 0);
        ctx.lineTo(0, MR * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#14121c";
        ctx.beginPath();
        ctx.arc(MR * 0.45, -0.6, 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (sim.started && Math.random() < dt * 30) fx.burst(MX - 3, sim.y, 1, "rgba(166,240,218,0.6)", { speed: 8, size: 0.5, decay: 2.5 });
      }
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (flash > 0) {
        flash = Math.max(0, flash - dt * 2.5);
        ctx.fillStyle = `rgba(166,240,218,${flash * 0.15})`;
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

  const flap = () => {
    const sim = simRef.current;
    if (!sim || sim.over) return;
    sim.flap();
    flapAt.current = performance.now();
    setStarted(true);
    sfx.jump(false);
    fxRef.current?.burst(MX - 2, sim.y + 2, 4, "rgba(255,255,255,0.5)", { speed: 16, size: 0.5 });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        if (!e.repeat) flap();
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
      onFinish({ score: sim.score, rounds: [{ points: sim.score, quality: Math.min(1, sim.passed / 40) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={a.game}>
      <GameHud round={passed} label="Pillars" prompt={over ? <span className={a.bad}>Crashed</span> : passed >= 10 ? <span className={a.good}>Keep going</span> : "Tap to flap"} score={score} timer={null} />
      <div
        className={a.field}
        onPointerDown={(e) => {
          e.preventDefault();
          flap();
        }}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="flutter-field" aria-label="Flutter. Tap to flap through the gaps." />
        {!started && !over && <span className={a.tapHint}>Tap to start flapping</span>}
      </div>
      <p className={a.hint}>Tap (or Space) to flap. Small, steady taps beat big ones.</p>
    </div>
  );
}
