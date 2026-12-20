"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, GEM_COLORS, Particles } from "@/games/kit/arcade";
import { drawBar, runLoop } from "@/games/kit/arcade-loop";
import type { GameViewProps } from "@/platform/types";
import { COLS, DIRS, type Dir, LanternSim, MAX_OIL, pilot, ROWS } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

/** Gems skip amber so they never look like an oil flask. */
const PLAIN = GEM_COLORS.filter((c) => c !== "#f3cf6a" && c !== "#ef8a6b");

/** Pixel layout of the maze inside the canvas (cells are square, the maze is centred, a strip at the bottom for the oil bar). */
function layout(w: number, h: number) {
  const bar = h * 0.045;
  const cs = Math.min(w / COLS, (h - bar) / ROWS);
  return { cs, ox: (w - cs * COLS) / 2, oy: (h - bar - cs * ROWS) / 2, bar };
}

export function LanternGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<LanternSim | null>(null);
  const [score, setScore] = useState(0);
  const [floor, setFloor] = useState(1);
  const [low, setLow] = useState(false);
  const [over, setOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new LanternSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const stopFit = fitCanvas(canvas);
    let wasStarted = false;
    let flicker = 0;
    let glow = 0;
    let fade = 0;

    const stopLoop = runLoop((dt, now) => {
      const { cs, ox, oy, bar } = layout(canvas.width, canvas.height);
      const cx = (c: number) => ox + ((c % COLS) + 0.5) * cs;
      const cy = (c: number) => oy + (Math.floor(c / COLS) + 0.5) * cs;
      for (const e of sim.step(dt)) {
        if (e.kind === "gem") {
          const col = PLAIN[e.cell % PLAIN.length]!;
          fx.burst(cx(e.cell), cy(e.cell), 14, [col, "#ffffff"], { speed: cs * 4, size: cs * 0.09, shape: 1 });
          floats.add(cx(e.cell), cy(e.cell) - cs * 0.6, `+${e.points}`, "#ffffff", cs * 0.5);
          sfx.coin();
        } else if (e.kind === "flask") {
          fx.burst(cx(e.cell), cy(e.cell), 18, ["#f3cf6a", "#ef8a6b", "#ffffff"], { speed: cs * 4, size: cs * 0.08 });
          floats.add(cx(e.cell), cy(e.cell) - cs * 0.6, "+oil", "#f3cf6a", cs * 0.5);
          glow = 1;
          sfx.sparkle();
          setLow(false);
        } else if (e.kind === "stairs") {
          fade = 1;
          setBanner({ k: now, text: `Floor ${e.floor} done`, sub: `+${e.points}` });
          sfx.solved();
        } else if (e.kind === "floor") {
          setFloor(e.floor);
          sfx.whoosh();
        } else if (e.kind === "low") {
          setLow(true);
          sfx.near();
        } else if (e.kind === "out") {
          setOver(true);
          sfx.timeUp();
        }
      }
      if (sim.started !== wasStarted) {
        wasStarted = sim.started;
        setStarted(true);
      }
      setScore(sim.score);
      canvas.dataset.pilot = String(pilot(sim) ?? "");
      canvas.dataset.floor = String(sim.floor.n);
      flicker += dt;
      glow = Math.max(0, glow - dt * 1.5);
      fade = sim.descend > 0 ? Math.min(1, fade + dt * 3) : Math.max(0, fade - dt * 2.5);

      const f = sim.floor;
      const p = sim.pos;
      const rad = sim.radius * (1 + 0.035 * Math.sin(flicker * 17) + 0.02 * Math.sin(flicker * 41));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#050408";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const light = (c: number) => {
        const d = Math.hypot((c % COLS) - p.x, Math.floor(c / COLS) - p.y);
        return Math.max(0, Math.min(1, 1.15 - d / rad));
      };
      const lit: number[] = [];
      // Floor tiles: lit by distance, remembered ones faintly.
      for (let c = 0; c < COLS * ROWS; c++) {
        const l = sim.over ? 0 : light(c);
        lit[c] = l;
        const known = sim.seen.has(c);
        if (!known && l <= 0) continue;
        const x = ox + (c % COLS) * cs;
        const y = oy + Math.floor(c / COLS) * cs;
        // Solid colours (no alpha) so neighbouring tiles never leave seams.
        ctx.fillStyle = l > 0 ? mix(MEM_FLOOR, LIT_FLOOR, 0.35 + l * 0.65) : MEM_FLOOR_S;
        ctx.fillRect(x, y, cs + 0.5, cs + 0.5);
      }
      // Walls along closed sides.
      ctx.lineCap = "square";
      const wallW = Math.max(1.5, cs * 0.16);
      for (let c = 0; c < COLS * ROWS; c++) {
        const l = lit[c]!;
        const known = sim.seen.has(c);
        if (!known && l <= 0) continue;
        const x = ox + (c % COLS) * cs;
        const y = oy + Math.floor(c / COLS) * cs;
        ctx.strokeStyle = l > 0 ? mix(MEM_WALL, LIT_WALL, 0.3 + l * 0.7) : MEM_WALL_S;
        ctx.lineWidth = wallW;
        ctx.beginPath();
        const o = f.open[c]!;
        if (!(o & DIRS[0].bit)) {
          ctx.moveTo(x, y);
          ctx.lineTo(x + cs, y);
        }
        if (!(o & DIRS[1].bit)) {
          ctx.moveTo(x + cs, y);
          ctx.lineTo(x + cs, y + cs);
        }
        if (!(o & DIRS[2].bit)) {
          ctx.moveTo(x, y + cs);
          ctx.lineTo(x + cs, y + cs);
        }
        if (!(o & DIRS[3].bit)) {
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + cs);
        }
        ctx.stroke();
      }
      // Stairs down.
      if (sim.seen.has(f.exit) || lit[f.exit]! > 0) {
        const x = cx(f.exit);
        const y = cy(f.exit);
        const pulse = 0.6 + 0.4 * Math.sin(now / 300);
        ctx.fillStyle = `rgba(95,208,176,${0.12 + pulse * 0.12})`;
        ctx.beginPath();
        ctx.arc(x, y, cs * 0.85, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 3; k++) {
          ctx.fillStyle = k === 0 ? "#5fd0b0" : k === 1 ? "#3c9e84" : "#25695a";
          ctx.fillRect(x - cs * 0.34 + k * cs * 0.06, y - cs * 0.3 + k * cs * 0.22, cs * (0.68 - k * 0.12), cs * 0.16);
        }
      }
      // Flasks and gems (seen ones only; remembered ones faintly).
      for (const c of f.flasks) {
        if (sim.got.has(c) || (!sim.seen.has(c) && lit[c]! <= 0)) continue;
        const x = cx(c);
        const y = cy(c) + Math.sin(now / 500 + c) * cs * 0.04;
        ctx.globalAlpha = 0.35 + 0.65 * Math.max(lit[c]!, 0.3);
        ctx.shadowColor = "#f3cf6a";
        ctx.shadowBlur = cs * 0.6;
        ctx.fillStyle = "#f3cf6a";
        ctx.beginPath();
        ctx.arc(x, y + cs * 0.08, cs * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - cs * 0.07, y - cs * 0.28, cs * 0.14, cs * 0.2);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#8a5a2b";
        ctx.fillRect(x - cs * 0.09, y - cs * 0.34, cs * 0.18, cs * 0.08);
        ctx.globalAlpha = 1;
      }
      for (const c of f.gems) {
        if (sim.got.has(c) || (!sim.seen.has(c) && lit[c]! <= 0)) continue;
        ctx.globalAlpha = 0.3 + 0.7 * lit[c]!;
        drawGem(ctx, cx(c), cy(c) + Math.sin(now / 420 + c) * cs * 0.05, cs * 0.24, PLAIN[c % PLAIN.length]!);
        ctx.globalAlpha = 1;
      }

      // Warm light around the lantern.
      const px = ox + (p.x + 0.5) * cs;
      const py = oy + (p.y + 0.5) * cs;
      if (!sim.over) {
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad * cs);
        g.addColorStop(0, `rgba(243,180,90,${0.22 + glow * 0.2})`);
        g.addColorStop(1, "rgba(243,180,90,0)");
        ctx.fillStyle = g;
        ctx.fillRect(px - rad * cs, py - rad * cs, rad * cs * 2, rad * cs * 2);
        ctx.globalCompositeOperation = "source-over";
      }
      // The lantern, its flame leaning toward the stairs.
      const s = cs * 0.34;
      ctx.fillStyle = "#3a3048";
      ctx.fillRect(px - s * 0.55, py + s * 0.2, s * 1.1, s * 0.35);
      ctx.strokeStyle = "#8a7fb8";
      ctx.lineWidth = Math.max(1, s * 0.12);
      ctx.strokeRect(px - s * 0.5, py - s * 0.75, s, s * 0.95);
      if (!sim.over) {
        const lean = sim.lean;
        const tipA = -Math.PI / 2 + Math.max(-1.1, Math.min(1.1, angleDiff(lean, -Math.PI / 2))) * 0.9;
        const fl = s * (0.65 + 0.35 * (sim.oil / MAX_OIL)) * (1 + 0.08 * Math.sin(flicker * 23));
        const bx = px;
        const by = py - s * 0.05;
        ctx.shadowColor = "#f3b45a";
        ctx.shadowBlur = cs * 0.8;
        ctx.fillStyle = "#f3cf6a";
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(tipA) * fl * 1.5, by + Math.sin(tipA) * fl * 1.5);
        ctx.quadraticCurveTo(bx + Math.cos(tipA + 1.4) * fl * 0.55, by + Math.sin(tipA + 1.4) * fl * 0.55, bx, by + fl * 0.25);
        ctx.quadraticCurveTo(bx + Math.cos(tipA - 1.4) * fl * 0.55, by + Math.sin(tipA - 1.4) * fl * 0.55, bx + Math.cos(tipA) * fl * 1.5, by + Math.sin(tipA) * fl * 1.5);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff6dc";
        ctx.beginPath();
        ctx.arc(bx + Math.cos(tipA) * fl * 0.3, by + Math.sin(tipA) * fl * 0.3, fl * 0.22, 0, Math.PI * 2);
        ctx.fill();
        // A faint wisp of light drifting off the flame tip shows the lean even when it is small.
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = "#f3cf6a";
        const wd = cs * (0.8 + ((now / 900) % 1) * 0.6);
        ctx.beginPath();
        ctx.arc(px + Math.cos(lean) * wd, py + Math.sin(lean) * wd, cs * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = "rgba(200,200,220,0.35)";
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(px + Math.sin(now / 400 + k) * s * 0.3, py - s * (0.6 + k * 0.45) - ((now / 30) % (s * 0.4)), s * (0.12 + k * 0.05), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (fade > 0) {
        ctx.fillStyle = `rgba(5,4,8,${fade})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height - bar);
      }
      // Oil gauge.
      const by2 = canvas.height - bar * 0.62;
      drawBar(ctx, canvas.width * 0.14, by2, canvas.width * 0.72, bar * 0.32, sim.oil / MAX_OIL, "#f3cf6a");
      ctx.fillStyle = "#f3cf6a";
      ctx.font = `700 ${bar * 0.42}px system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("OIL", canvas.width * 0.12, by2 + bar * 0.16);
      return !sim.over || fx.count > 0 || floats.list.length > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [seed]);

  useEffect(() => {
    const map: Record<string, Dir> = { ArrowUp: 0, w: 0, W: 0, ArrowRight: 1, d: 1, D: 1, ArrowDown: 2, s: 2, S: 2, ArrowLeft: 3, a: 3, A: 3 };
    const held: Dir[] = [];
    const down = (e: KeyboardEvent) => {
      const d = map[e.key];
      if (d === undefined) return;
      e.preventDefault();
      if (e.repeat) return;
      if (!held.includes(d)) held.push(d);
      simRef.current?.hold(d);
    };
    const up = (e: KeyboardEvent) => {
      const d = map[e.key];
      if (d === undefined) return;
      const i = held.indexOf(d);
      if (i >= 0) held.splice(i, 1);
      simRef.current?.hold(held.length ? held[held.length - 1]! : null);
    };
    const blur = () => {
      held.length = 0;
      simRef.current?.hold(null);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      onFinish({ score: sim.score, rounds: [{ points: sim.score, quality: Math.min(1, sim.floorsDone / 5) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const drag = useRef<{ x: number; y: number; moved: boolean; id: number } | null>(null);
  const dirOf = (dx: number, dy: number): Dir => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
  return (
    <div className={a.game} data-testid="lantern">
      <GameHud
        round={floor}
        label="Floor"
        prompt={over ? <span className={a.bad}>The light is out</span> : low ? <span className={a.bad}>Oil low, find a flask</span> : started ? "Follow the flame" : "Find the stairs down"}
        score={score}
        timer={null}
      />
      <div
        className={a.field}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          drag.current = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          // Swipes chain: every 20 px of drag in a new direction queues a turn.
          if (Math.hypot(dx, dy) > 20) {
            simRef.current?.queue(dirOf(dx, dy));
            d.x = e.clientX;
            d.y = e.clientY;
            d.moved = true;
          }
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          const sim = simRef.current;
          if (!d || !sim || d.moved) return;
          // A tap: walk toward where you tapped.
          const canvas = canvasRef.current!;
          const r = canvas.getBoundingClientRect();
          const k = canvas.width / Math.max(1, r.width);
          const { cs, ox, oy } = layout(canvas.width, canvas.height);
          const p = sim.pos;
          const px = (ox + (p.x + 0.5) * cs) / k + r.left;
          const py = (oy + (p.y + 0.5) * cs) / k + r.top;
          sim.queue(dirOf(e.clientX - px, e.clientY - py));
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="lantern-field" aria-label="Lantern. Walk the dark maze with arrow keys or swipes and find the stairs down before the oil runs out." />
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {!started && !over && <span className={a.tapHint}>Swipe or use the arrow keys</span>}
      </div>
      <p className={a.hint}>The flame leans toward the stairs. Flasks of oil hide in dead ends.</p>
    </div>
  );
}

const MEM_FLOOR: [number, number, number] = [20, 17, 31];
const LIT_FLOOR: [number, number, number] = [62, 49, 40];
const MEM_WALL: [number, number, number] = [62, 54, 104];
const LIT_WALL: [number, number, number] = [236, 214, 170];
function mix(a: [number, number, number], b: [number, number, number], k: number) {
  const t = Math.max(0, Math.min(1, k));
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

const MEM_FLOOR_S = mix(MEM_FLOOR, MEM_FLOOR, 0);
const MEM_WALL_S = mix(MEM_WALL, MEM_WALL, 0);

function angleDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
