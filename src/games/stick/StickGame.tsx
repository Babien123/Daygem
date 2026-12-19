"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, GEM_COLORS, Particles, Shake } from "@/games/kit/arcade";
import type { GameViewProps } from "@/platform/types";
import { CX, CY, ENTRY, FLIGHT, H, LIVES, PIN_LEN, R, StickSim, THROW_Y, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

const WHEELS = GEM_COLORS.filter((c) => c !== "#f3cf6a");

interface Loose {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  life: number;
}

/** A crystal pin pointing along +x, tip at the origin. */
function drawPin(ctx: CanvasRenderingContext2D, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#f4f1ff";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(PIN_LEN * 0.75, -1.3);
  ctx.lineTo(PIN_LEN * 0.75, 1.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c9c1ff";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(PIN_LEN * 0.75, 0);
  ctx.lineTo(PIN_LEN * 0.75, 1.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a497ff";
  ctx.fillRect(PIN_LEN * 0.75, -2.1, 1.2, 4.2);
  ctx.fillStyle = "#6c5fd0";
  ctx.fillRect(PIN_LEN * 0.75 + 1.2, -0.9, PIN_LEN * 0.25 - 1.2, 1.8);
  ctx.globalAlpha = 1;
}

export function StickGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<StickSim | null>(null);
  const [score, setScore] = useState(0);
  const [stage, setStage] = useState(1);
  const [lives, setLives] = useState(LIVES);
  const [over, setOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new StickSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const loose: Loose[] = [];
    let raf = 0;
    let last = performance.now();
    let hitPulse = 0;
    let redFlash = 0;
    let shownStage = 1;
    let enterK = 1;
    const stopFit = fitCanvas(canvas);
    const hurt = () => {
      const f = fieldRef.current;
      if (!f) return;
      f.removeAttribute("data-hurt");
      void f.offsetWidth;
      f.setAttribute("data-hurt", "");
    };
    const wheelColor = () => (sim.stage.boss ? "#f3cf6a" : WHEELS[(sim.stage.n - 1) % WHEELS.length]!);
    const rimPoint = (local: number, rad: number) => {
      const w = local + sim.angle;
      return { x: CX + Math.cos(w) * rad, y: CY + Math.sin(w) * rad };
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const wasStuck = [...sim.stuck];
      const wasAngle = sim.angle;
      for (const e of sim.step(dt)) {
        if (e.kind === "stick") {
          hitPulse = 1;
          sfx.place();
          shake.add(0.12);
          const p = rimPoint(e.angle, R);
          fx.burst(p.x, p.y, 6, ["#ffffff", wheelColor()], { speed: 30, shape: 1, size: 0.7 });
          floats.add(CX + 14, CY + R + 10, "+10", "#ffffff", 4.2);
        } else if (e.kind === "gem") {
          const p = rimPoint(e.angle, R + 2.5);
          fx.burst(p.x, p.y, 18, ["#f3cf6a", "#ffffff"], { speed: 55, shape: 1 });
          floats.add(p.x, p.y - 6, "+25", "#f3cf6a", 5.2);
          sfx.sparkle();
        } else if (e.kind === "clash") {
          loose.push({ x: CX, y: CY + R + 2, vx: (Math.random() - 0.5) * 50, vy: 70, rot: ENTRY, spin: (Math.random() < 0.5 ? -1 : 1) * 14, life: 1.4 });
          fx.burst(CX, CY + R + 2, 16, ["#ef6b6b", "#ffffff"], { speed: 50, shape: 1 });
          shake.add(0.8);
          redFlash = 1;
          sfx.wrong();
          hurt();
          setLives(sim.lives);
        } else if (e.kind === "clear") {
          // Wheel bursts: shards from the rim, pins fly out.
          const col = wheelColor();
          for (let i = 0; i < 18; i++) {
            const p = rimPoint((i / 18) * Math.PI * 2, R * 0.7);
            fx.burst(p.x, p.y, 3, [col, "#ffffff"], { speed: 70, shape: 1, gravity: 60, size: 1.6, decay: 0.9 });
          }
          for (const pa of wasStuck.concat([ENTRY - wasAngle])) {
            const w = pa + wasAngle;
            loose.push({ x: CX + Math.cos(w) * R, y: CY + Math.sin(w) * R, vx: Math.cos(w) * 60, vy: Math.sin(w) * 60 - 20, rot: w, spin: (Math.random() - 0.5) * 16, life: 1.3 });
          }
          shake.add(0.7);
          sfx.solved();
          setBanner({ k: now, text: sim.stage.boss ? "Boss down!" : `Wheel ${e.stage} shattered`, sub: `+${e.bonus}` });
        } else if (e.kind === "over") {
          setOver(true);
        }
      }
      if (sim.stage.n !== shownStage) {
        shownStage = sim.stage.n;
        enterK = 0;
        setStage(shownStage);
        if (sim.stage.boss) setBanner({ k: now, text: "Boss wheel", sub: "It spins how it likes" });
      }
      enterK = Math.min(1, enterK + dt * 3);
      setScore(sim.score);
      canvas.dataset.safe = sim.safeNow() ? "1" : "0";
      canvas.dataset.left = String(sim.left);
      canvas.dataset.stage = String(sim.stage.n);

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const bg = ctx.createRadialGradient(CX * sx, CY * sy, 4, CX * sx, CY * sy, canvas.height);
      bg.addColorStop(0, sim.stage.boss ? "#2a1f14" : "#1a1730");
      bg.addColorStop(1, "#08070d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);
      // Slow light rays behind the wheel.
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(now / 9000);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.fillStyle = "rgba(164,151,255,0.035)";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(120, -10);
        ctx.lineTo(120, 10);
        ctx.fill();
      }
      ctx.restore();

      if (!sim.clearing) {
        const scale = 0.4 + 0.6 * (1 - Math.pow(1 - enterK, 3)) + hitPulse * 0.04;
        hitPulse = Math.max(0, hitPulse - dt * 6);
        ctx.save();
        ctx.translate(CX, CY - hitPulse * 0.8);
        ctx.scale(scale, scale);
        ctx.rotate(sim.angle);
        // Stuck pins (behind the wheel so the tips hide in it).
        for (const p of sim.stuck) {
          ctx.save();
          ctx.rotate(p);
          ctx.translate(R - 3, 0);
          drawPin(ctx);
          ctx.restore();
        }
        // Faceted wheel.
        const col = wheelColor();
        const sides = sim.stage.boss ? 10 : 12;
        ctx.shadowColor = col;
        ctx.shadowBlur = 16;
        ctx.fillStyle = col;
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
          const t = (i / sides) * Math.PI * 2;
          ctx.lineTo(Math.cos(t) * R, Math.sin(t) * R);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        for (let i = 0; i < sides; i++) {
          const t0 = (i / sides) * Math.PI * 2;
          const t1 = ((i + 1) / sides) * Math.PI * 2;
          ctx.fillStyle = i % 2 ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.12)";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(t0) * R, Math.sin(t0) * R);
          ctx.lineTo(Math.cos(t1) * R, Math.sin(t1) * R);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * Math.PI * 2;
          ctx.lineTo(Math.cos(t) * R * 0.42, Math.sin(t) * R * 0.42);
        }
        ctx.fill();
        if (sim.stage.boss) {
          ctx.fillStyle = "#b8463e";
          ctx.beginPath();
          ctx.arc(0, 0, R * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        // Rim gems.
        for (const g of sim.gems) {
          ctx.save();
          ctx.rotate(g);
          ctx.translate(R + 2.6, 0);
          ctx.shadowColor = "#f3cf6a";
          ctx.shadowBlur = 6;
          drawGem(ctx, 0, 0, 2.4, "#f3cf6a", Math.PI / 2);
          ctx.shadowBlur = 0;
          ctx.restore();
        }
        ctx.restore();
      }

      // Pins in flight and the next pin waiting.
      for (const f of sim.flying) {
        const k = Math.min(1, f.t / FLIGHT);
        const tipY = THROW_Y - (THROW_Y - (CY + R - 3)) * k;
        ctx.save();
        ctx.translate(CX, tipY);
        ctx.rotate(Math.PI / 2);
        drawPin(ctx);
        ctx.restore();
        ctx.fillStyle = "rgba(244,241,255,0.12)";
        ctx.fillRect(CX - 0.8, tipY + PIN_LEN, 1.6, 10);
      }
      const ready = sim.left - sim.flying.length > 0 && !sim.over && !sim.clearing;
      if (ready) {
        ctx.save();
        ctx.translate(CX, THROW_Y);
        ctx.rotate(Math.PI / 2);
        drawPin(ctx, sim.flying.length ? 0.4 : 1);
        ctx.restore();
      }
      // Pins left: a column in the lower left.
      for (let i = 0; i < sim.left; i++) {
        const y = H - 6 - i * 4.2;
        ctx.fillStyle = i < sim.left - sim.flying.length ? "#c9c1ff" : "rgba(201,193,255,0.25)";
        ctx.beginPath();
        ctx.moveTo(6, y);
        ctx.lineTo(12, y - 0.8);
        ctx.lineTo(12, y + 0.8);
        ctx.fill();
        ctx.fillStyle = "#6c5fd0";
        ctx.fillRect(12, y - 0.8, 2.6, 1.6);
      }
      // Loose pins tumbling away.
      for (let i = loose.length - 1; i >= 0; i--) {
        const l = loose[i]!;
        l.life -= dt;
        l.vy += 160 * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.rot += l.spin * dt;
        if (l.life <= 0) {
          loose.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot);
        drawPin(ctx, Math.min(1, l.life * 2));
        ctx.restore();
      }
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (redFlash > 0) {
        redFlash = Math.max(0, redFlash - dt * 3);
        ctx.fillStyle = `rgba(239,107,107,${redFlash * 0.18})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (!sim.over || fx.count || loose.length) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopFit();
    };
  }, [seed]);

  const throwPin = () => {
    const sim = simRef.current;
    if (!sim || !sim.throwPin()) return;
    setStarted(true);
    sfx.whoosh();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) throwPin();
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
      onFinish({ score: sim.score, rounds: [{ points: sim.score, quality: Math.min(1, (sim.stage.n - 1) / 10) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1400);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const boss = stage % 5 === 0;
  return (
    <div className={a.game}>
      <GameHud round={stage} label="Wheel" prompt={over ? <span className={a.bad}>Out of lives</span> : boss ? <span className={a.good}>Boss wheel</span> : "Tap to throw"} score={score} timer={null} />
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
          throwPin();
        }}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="stick-field" aria-label="Stick. Tap to throw a pin into the spinning wheel." />
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {!started && !over && <span className={a.tapHint}>Tap to throw</span>}
      </div>
      <p className={a.hint}>Wait for a clear gap. Spear the gold gems on the rim for extra.</p>
    </div>
  );
}
