"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, Particles, Shake } from "@/games/kit/arcade";
import type { GameViewProps } from "@/platform/types";
import { createCourse, HopperSim, PX, sawY, SIZE, speedAt, VH, VW } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Hopper.module.css";

/** The world changes colour every 600 metres. */
const BIOMES = [
  { name: "Dusk", sky: ["#2a1838", "#0d0b12"], line: "#e08fb0", hill: "rgba(224,143,176,0.09)", far: "rgba(164,151,255,0.07)" },
  { name: "Lagoon", sky: ["#0f2a33", "#081014"], line: "#5fd0b0", hill: "rgba(95,208,176,0.09)", far: "rgba(114,176,245,0.07)" },
  { name: "Ember", sky: ["#331a12", "#0f0907"], line: "#ef8a6b", hill: "rgba(239,138,107,0.1)", far: "rgba(243,207,106,0.06)" },
  { name: "Aurora", sky: ["#1a1838", "#08080f"], line: "#a497ff", hill: "rgba(164,151,255,0.1)", far: "rgba(95,208,176,0.07)" },
  { name: "Gold", sky: ["#2e2610", "#0c0a05"], line: "#f3cf6a", hill: "rgba(243,207,106,0.09)", far: "rgba(239,138,107,0.06)" },
];
const BIOME_LEN = 6000;

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16));
  const pb = [1, 3, 5].map((k) => parseInt(b.slice(k, k + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i]! - v) * t)).join(",")})`;
}

export function HopperGame({ seed, onFinish }: GameViewProps) {
  const course = useMemo(() => createCourse(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<HopperSim | null>(null);
  const [score, setScore] = useState(0);
  const [meters, setMeters] = useState(0);
  const [over, setOver] = useState<null | "gap" | "spike" | "saw" | "wall">(null);
  const [zone, setZone] = useState<{ n: number; name: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);
  const fxRef = useRef<{ fx: Particles; floats: Floaters; shake: Shake } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new HopperSim({ ...course, picks: course.picks.map((c) => ({ ...c })), spikes: course.spikes.map((x) => ({ ...x })) });
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    fxRef.current = { fx, floats, shake };
    const ghosts: { x: number; y: number; life: number; rot: number }[] = [];
    let raf = 0;
    let last = performance.now();
    let spin = 0;
    let squash = 0;
    let lastShown = -1;
    let biome = 0;
    const stopFit = fitCanvas(canvas);

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (const e of sim.step(dt)) {
        if (e.kind === "pick") {
          const px = e.pick.x - sim.d;
          if (e.pick.kind === "coin") {
            fx.burst(px, e.pick.y, 7, "#f0d77a", { speed: 30, size: 0.7 });
            sfx.coin();
          } else if (e.pick.kind === "gem") {
            fx.ring(px, e.pick.y, 16, "#a497ff", 45, 0.8);
            fx.burst(px, e.pick.y, 14, ["#a497ff", "#ffffff"], { speed: 50, shape: 1, size: 1 });
            floats.add(px, e.pick.y - 6, "+50", "#c9b8ff", 6);
            sfx.sparkle();
          } else {
            fx.ring(px, e.pick.y, 14, "#72b0f5", 40, 0.8);
            floats.add(px, e.pick.y - 6, "Shield", "#9ccbff", 5);
            sfx.sparkle();
          }
        }
        if (e.kind === "land") {
          squash = e.hard ? 1.3 : 1;
          fx.burst(PX + SIZE / 2, sim.y + SIZE, e.hard ? 9 : 5, "#8a8f9c", { speed: 22, size: 0.7, gravity: 60, up: 8 });
          if (e.hard) shake.add(0.15);
          sfx.place();
        }
        if (e.kind === "near") {
          floats.add(e.x, e.y, "Close! +5", "#f3cf6a", 4.2);
          sfx.blip(0.7);
        }
        if (e.kind === "shield") {
          fx.ring(e.x, e.y + SIZE / 2, 24, "#9ccbff", 70, 1);
          shake.add(0.4);
          floats.add(e.x, e.y - 6, "Saved!", "#9ccbff", 5);
          sfx.hit(3);
        }
        if (e.kind === "crash") {
          const cy = Math.min(VH - 4, sim.y + SIZE / 2);
          fx.burst(PX + SIZE / 2, cy, 34, ["#fff4fa", "#e08fb0", "#f3cf6a"], { speed: 80, size: 1.1, gravity: 120, shape: 2 });
          fx.ring(PX + SIZE / 2, cy, 20, "#ffffff", 60, 0.7);
          shake.add(0.9);
          setOver(e.why);
          sfx.thud();
        }
      }
      const shown = sim.score;
      if (shown !== lastShown) {
        lastShown = shown;
        setScore(shown);
        setMeters(Math.floor(sim.d / 10));
      }
      const b = Math.floor(sim.d / BIOME_LEN) % BIOMES.length;
      if (b !== biome) {
        biome = b;
        setZone({ n: now, name: BIOMES[b]!.name });
        sfx.solved();
      }
      canvas.dataset.grounded = sim.grounded ? "1" : "0";

      const sc = canvas.width / VW;
      const top = canvas.height / sc - VH;
      const [ox, oy] = shake.offset(dt, 2.4);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // Sky blends into the next biome over the last 15% of the current one.
      const within = (sim.d % BIOME_LEN) / BIOME_LEN;
      const B = BIOMES[biome]!;
      const NB = BIOMES[(biome + 1) % BIOMES.length]!;
      const blend = Math.max(0, (within - 0.85) / 0.15);
      const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
      sky.addColorStop(0, mix(B.sky[0]!, NB.sky[0]!, blend));
      sky.addColorStop(1, mix(B.sky[1]!, NB.sky[1]!, blend));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sc, 0, 0, sc, ox * sc, (top + oy) * sc);
      const line = blend > 0.5 ? NB.line : B.line;

      // Parallax: stars, far ridge, near hills.
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      for (let i = 0; i < 34; i++) {
        const x = (((i * 47.3 - sim.d * 0.05) % VW) + VW) % VW;
        const tw = 0.3 + 0.3 * Math.sin(now / 400 + i);
        ctx.globalAlpha = tw;
        ctx.fillRect(x, -top + ((i * 13.7) % (40 + top)), 0.6, 0.6);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = B.far;
      ctx.beginPath();
      ctx.moveTo(0, VH);
      for (let x = 0; x <= VW + 3; x += 3) ctx.lineTo(x, 40 + Math.sin((x + sim.d * 0.12) / 30) * 9 + Math.sin((x + sim.d * 0.12) / 11) * 3);
      ctx.lineTo(VW + 3, VH);
      ctx.fill();
      ctx.fillStyle = B.hill;
      ctx.beginPath();
      ctx.moveTo(0, VH);
      for (let x = 0; x <= VW + 3; x += 3) ctx.lineTo(x, 56 + Math.sin((x + sim.d * 0.3) / 22) * 6 + Math.sin((x + sim.d * 0.3) / 9) * 2);
      ctx.lineTo(VW + 3, VH);
      ctx.fill();
      // The pits: darkness rising from below.
      const pit = ctx.createLinearGradient(0, 62, 0, VH);
      pit.addColorStop(0, "rgba(5,4,8,0)");
      pit.addColorStop(1, "rgba(5,4,8,0.95)");
      ctx.fillStyle = pit;
      ctx.fillRect(-2, 62, VW + 4, VH - 62 + 2);

      // Ground and ledges.
      for (const p of sim.course.platforms) {
        const x0 = p.x0 - sim.d;
        const x1 = p.x1 - sim.d;
        if (x1 < -5) continue;
        if (x0 > VW + 5) break;
        if (p.ledge) {
          ctx.fillStyle = "#2f2b38";
          ctx.beginPath();
          ctx.roundRect(x0, p.top, x1 - x0, 3.4, 1.7);
          ctx.fill();
          ctx.fillStyle = line;
          ctx.fillRect(x0 + 1, p.top, x1 - x0 - 2, 0.8);
          continue;
        }
        const g = ctx.createLinearGradient(0, p.top, 0, VH);
        g.addColorStop(0, "#2a2733");
        g.addColorStop(1, "#121117");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x0, p.top, x1 - x0, VH - p.top + 30, [2, 2, 0, 0]);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.04)";
        for (let k = x0 + 6; k < x1 - 4; k += 10) ctx.fillRect(k, p.top + 5 + ((k * 7) % 9), 3, 1);
        ctx.shadowColor = line;
        ctx.shadowBlur = 4;
        ctx.fillStyle = line;
        ctx.fillRect(x0, p.top, x1 - x0, 1);
        ctx.shadowBlur = 0;
      }
      // Spikes.
      for (const sp of sim.course.spikes) {
        const x = sp.x - sim.d;
        if (x < -10) continue;
        if (x > VW + 10) break;
        ctx.fillStyle = "#e5675f";
        ctx.shadowColor = "rgba(229,103,95,0.8)";
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.moveTo(x, sp.top);
        ctx.lineTo(x + sp.w / 2, sp.top - 8);
        ctx.lineTo(x + sp.w, sp.top);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath();
        ctx.moveTo(x + sp.w / 2, sp.top - 8);
        ctx.lineTo(x + sp.w / 2 + 1, sp.top - 2);
        ctx.lineTo(x + sp.w / 2 - 0.4, sp.top - 2);
        ctx.fill();
      }
      // Saws.
      for (const sw of sim.course.saws) {
        const x = sw.x - sim.d;
        if (x < -10) continue;
        if (x > VW + 10) break;
        const y = sawY(sw, sim.t);
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 0.6;
        if (sw.amp > 0.5) {
          ctx.beginPath();
          ctx.moveTo(x, sw.y - sw.amp);
          ctx.lineTo(x, sw.y + sw.amp);
          ctx.stroke();
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-now / 90);
        ctx.fillStyle = "#c9ccd6";
        ctx.shadowColor = "rgba(229,103,95,0.6)";
        ctx.shadowBlur = 5;
        ctx.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const r = k % 2 ? sw.r * 0.78 : sw.r;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#2a2833";
        ctx.beginPath();
        ctx.arc(0, 0, sw.r * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Coins, gems, shields.
      for (const c of sim.course.picks) {
        if (c.taken) continue;
        const x = c.x - sim.d;
        if (x < -6) continue;
        if (x > VW + 6) break;
        if (c.kind === "coin") {
          const w = Math.abs(Math.cos(now / 220 + c.x));
          ctx.fillStyle = "#f0d77a";
          ctx.beginPath();
          ctx.ellipse(x, c.y, 2.2 * Math.max(0.25, w), 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillRect(x - 0.4 * w, c.y - 1.3, 0.8 * w, 1);
        } else if (c.kind === "gem") {
          ctx.shadowColor = "#a497ff";
          ctx.shadowBlur = 8;
          drawGem(ctx, x, c.y + Math.sin(now / 300) * 1.2, 3.6, "#a497ff");
          ctx.shadowBlur = 0;
        } else {
          ctx.strokeStyle = "#9ccbff";
          ctx.lineWidth = 0.8;
          ctx.globalAlpha = 0.6 + 0.3 * Math.sin(now / 200);
          ctx.beginPath();
          ctx.arc(x, c.y, 3.6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#9ccbff";
          ctx.beginPath();
          ctx.moveTo(x, c.y - 2);
          ctx.lineTo(x + 1.8, c.y - 1);
          ctx.lineTo(x + 1.4, c.y + 1.2);
          ctx.lineTo(x, c.y + 2.2);
          ctx.lineTo(x - 1.4, c.y + 1.2);
          ctx.lineTo(x - 1.8, c.y - 1);
          ctx.fill();
        }
      }
      // Runner: afterimages on double jumps, squash on landing, eyes looking ahead.
      if (!sim.over) {
        spin = sim.grounded ? 0 : spin + dt * (sim.jumps === 2 ? 15 : 8);
        if (!sim.grounded && sim.jumps === 2) ghosts.push({ x: PX + SIZE / 2, y: sim.y + SIZE / 2, life: 1, rot: spin });
        squash = Math.max(0, squash - dt * 6);
        for (let i = ghosts.length - 1; i >= 0; i--) {
          const gh = ghosts[i]!;
          gh.life -= dt * 4;
          gh.x -= speedAt(sim.t) * dt;
          if (gh.life <= 0) {
            ghosts.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = gh.life * 0.3;
          ctx.translate(gh.x, gh.y);
          ctx.rotate(gh.rot);
          ctx.fillStyle = line;
          ctx.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE);
          ctx.restore();
        }
        ctx.save();
        ctx.translate(PX + SIZE / 2, sim.y + SIZE / 2);
        const stretch = sim.grounded ? 0 : Math.max(-0.15, Math.min(0.15, -sim.vy / 1400));
        ctx.rotate(sim.grounded ? 0 : spin);
        ctx.scale(1 + squash * 0.2 - stretch, 1 - squash * 0.2 + stretch);
        ctx.shadowColor = "rgba(255,225,240,0.9)";
        ctx.shadowBlur = 9;
        ctx.fillStyle = "#fff4fa";
        ctx.beginPath();
        ctx.roundRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE, 1.8);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#1a1a20";
        ctx.fillRect(0.5, -1.8, 1.2, 1.6);
        ctx.fillRect(2.2, -1.8, 1.2, 1.6);
        ctx.fillStyle = line;
        ctx.fillRect(-SIZE / 2, SIZE / 2 - 1.4, SIZE, 1.4);
        ctx.restore();
        if (sim.shield) {
          ctx.strokeStyle = "rgba(156,203,255,0.8)";
          ctx.lineWidth = 0.7;
          ctx.globalAlpha = 0.55 + 0.25 * Math.sin(now / 150);
          ctx.beginPath();
          ctx.arc(PX + SIZE / 2, sim.y + SIZE / 2, SIZE * 0.95, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        if (sim.grounded && Math.random() < dt * 20) fx.burst(PX, sim.y + SIZE, 1, "rgba(255,255,255,0.35)", { speed: 10, size: 0.5, decay: 3 });
      }
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (!sim.over || fx.count) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopFit();
    };
  }, [course]);

  const press = () => {
    const ev = simRef.current?.press() ?? [];
    for (const e of ev)
      if (e.kind === "jump") {
        sfx.jump(e.double);
        const f = fxRef.current;
        const sim = simRef.current;
        if (f && sim) f.fx.burst(PX + SIZE / 2, sim.y + SIZE, e.double ? 10 : 5, e.double ? "#ffffff" : "rgba(255,255,255,0.5)", { speed: e.double ? 34 : 18, size: 0.7 });
      }
  };
  const release = () => simRef.current?.release();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        if (!e.repeat) press();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") release();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      const pts = sim.score;
      onFinish({ score: pts, rounds: [{ points: pts, quality: Math.min(1, sim.d / 8000) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const crashText = over === "spike" ? "Spiked" : over === "saw" ? "Sawn" : over === "wall" ? "Bonk!" : "Fell";
  return (
    <div className={s.game}>
      <GameHud round={meters} label="Metres" prompt={over ? <span className={s.bad}>{crashText}</span> : meters < 8 ? "Tap to jump, hold to go higher" : "Faster now…"} score={score} timer={null} />
      <div className={s.field} data-over={over || undefined}>
        <canvas
          ref={canvasRef}
          className={s.canvas}
          data-testid="hopper-field"
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture?.(e.pointerId);
            } catch {
              /* synthetic pointer */
            }
            press();
          }}
          onPointerUp={release}
          onPointerCancel={release}
          aria-label="Hopper. Tap to jump, hold to jump higher, tap again in the air to jump twice."
        />
        {zone && (
          <span key={zone.n} className={s.zone}>
            {zone.name}
          </span>
        )}
      </div>
      <p className={s.hint}>Tap (or Space) to jump, hold for height, tap again mid-air to double-jump. Gems are 50.</p>
    </div>
  );
}
