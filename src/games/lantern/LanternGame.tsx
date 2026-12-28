"use client";

import { useEffect, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, gem, glow, Particles, stamp, sunglow } from "@/games/kit/arcade";
import { runLoop } from "@/games/kit/arcade-loop";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { COLS, DIRS, type Dir, LanternSim, MAX_OIL, pilot, ROWS } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import { Cellar } from "./Cellar";
import s from "./Lantern.module.css";

const TAU = Math.PI * 2;
/** One square of the maze, in the units the canvas is drawn in. */
const CELL = 10;
const W = COLS * CELL;
const H = ROWS * CELL;
const GOLD = HUES.gold;
/** Gems skip gold and orange so they never look like an oil flask. */
const PLAIN = [HUES.teal, HUES.lime, HUES.ice, HUES.green];

/**
 * How the light falls: amber at the lantern, then coral and magenta, out to the violet of what you only remember.
 * (Straight from amber to violet it would go grey on the way.)
 */
const FLOOR = ["#ffd06a", "#ff9c46", "#f4637a", "#b548cc", "#7647ea"];
const WALL = ["#fffbe6", "#fff0c4", "#ffd6dc", "#e6c2ff", "#c3a9ff"];
const FOOT = ["#c45a0c", "#b8420f", "#96205a", "#6a1f98", "#3d1c9c"];
const FALL = [0, 0.34, 0.6, 0.82, 1];

function lamp(g: CanvasRenderingContext2D) {
  const gold = g.createLinearGradient(-0.7, 0, 0.7, 0);
  gold.addColorStop(0, "#ffe9a0");
  gold.addColorStop(0.45, GOLD.a);
  gold.addColorStop(1, "#b8660a");
  g.lineCap = g.lineJoin = "round";
  // ring to carry it by
  g.strokeStyle = GOLD.lo;
  g.lineWidth = 0.24;
  g.beginPath();
  g.arc(0, -1.12, 0.26, 0, TAU);
  g.stroke();
  g.strokeStyle = GOLD.a;
  g.lineWidth = 0.13;
  g.stroke();
  // glass
  g.fillStyle = "rgba(255,246,208,0.55)";
  g.beginPath();
  g.roundRect(-0.56, -0.62, 1.12, 1.3, 0.22);
  g.fill();
  // frame
  g.strokeStyle = GOLD.lo;
  g.lineWidth = 0.2;
  g.beginPath();
  g.moveTo(-0.56, -0.55);
  g.lineTo(-0.6, 0.6);
  g.moveTo(0.56, -0.55);
  g.lineTo(0.6, 0.6);
  g.stroke();
  g.strokeStyle = GOLD.a;
  g.lineWidth = 0.1;
  g.stroke();
  // roof and foot
  for (const [y, top, bottom, h] of [
    [-0.92, 0.3, 0.74, 0.34],
    [0.6, 0.7, 0.8, 0.32],
  ] as const) {
    g.fillStyle = GOLD.lo;
    g.beginPath();
    g.moveTo(-top - 0.05, y);
    g.lineTo(top + 0.05, y);
    g.lineTo(bottom + 0.05, y + h + 0.1);
    g.lineTo(-bottom - 0.05, y + h + 0.1);
    g.fill();
    g.fillStyle = gold;
    g.beginPath();
    g.moveTo(-top, y);
    g.lineTo(top, y);
    g.lineTo(bottom, y + h);
    g.lineTo(-bottom, y + h);
    g.fill();
  }
}

function flask(g: CanvasRenderingContext2D) {
  const bottle = () => {
    g.beginPath();
    g.moveTo(-0.24, -0.78);
    g.lineTo(-0.24, -0.34);
    g.arc(0, 0.26, 0.66, -Math.PI * 0.64, Math.PI * 1.64, true);
    g.lineTo(0.24, -0.78);
    g.closePath();
  };
  g.lineJoin = "round";
  g.strokeStyle = "#ffffff";
  g.lineWidth = 0.3;
  bottle();
  g.stroke();
  const oil = g.createLinearGradient(0, -0.6, 0, 0.9);
  oil.addColorStop(0, "#ffe27a");
  oil.addColorStop(1, "#ee7a0c");
  g.fillStyle = oil;
  g.fill();
  g.fillStyle = "#a4480a";
  g.beginPath();
  g.roundRect(-0.3, -1.06, 0.6, 0.32, 0.1);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.beginPath();
  g.ellipse(-0.28, 0.02, 0.1, 0.2, 0.6, 0, TAU);
  g.fill();
}

export function LanternGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const oilRef = useRef<HTMLSpanElement>(null);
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
    const floats = new Floaters(0);
    const stopFit = fitCanvas(canvas);
    let wasStarted = false;
    let flicker = 0;
    let flare = 0;
    /** How far the view has opened again after the stairs, and how much of the light is left once the oil is gone. */
    let opened = 1;
    let ember = 1;
    /** Squares you have seen: when, and the walls round them (made again when there are more). */
    let mapped = -1;
    let since = new Map<number, number>();
    let walls = new Path2D();

    const stopLoop = runLoop((dt, now) => {
      const cx = (c: number) => ((c % COLS) + 0.5) * CELL;
      const cy = (c: number) => (Math.floor(c / COLS) + 0.5) * CELL;
      for (const e of sim.step(dt)) {
        if (e.kind === "gem") {
          const hue = PLAIN[e.cell % PLAIN.length]!;
          fx.burst(cx(e.cell), cy(e.cell), 16, [hue.a, "#ffffff"], { speed: 44, size: 1.1, shape: 1 });
          floats.add(cx(e.cell), cy(e.cell) - 8, `+${e.points}`, "#ffffff", 7);
          sfx.coin();
        } else if (e.kind === "flask") {
          fx.burst(cx(e.cell), cy(e.cell), 22, ["#ffe27a", HUES.orange.a, "#ffffff"], { speed: 48, size: 1.1 });
          floats.add(cx(e.cell), cy(e.cell) - 8, "+oil", "#ffd84d", 8);
          flare = 1;
          sfx.sparkle();
          setLow(false);
        } else if (e.kind === "stairs") {
          fx.ring(cx(sim.cell), cy(sim.cell), 22, "#9dffee", 54, 1);
          setBanner({ k: now, text: `Floor ${e.floor} done`, sub: `+${e.points}` });
          sfx.solved();
        } else if (e.kind === "floor") {
          setFloor(e.floor);
          opened = 0;
          mapped = -1;
          since = new Map();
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
      if (oilRef.current) oilRef.current.style.transform = `scaleX(${Math.max(0, sim.oil / MAX_OIL).toFixed(3)})`;
      flicker += dt;
      flare = Math.max(0, flare - dt * 1.5);
      if (sim.over) ember = Math.max(0, ember - dt * 1.6);
      if (sim.descend <= 0) opened = Math.min(1, opened + dt * 2.6);

      const f = sim.floor;
      const p = sim.pos;
      const px = (p.x + 0.5) * CELL;
      const py = (p.y + 0.5) * CELL;
      const rad = Math.max(0.05, sim.radius * ember * (1 + flare * 0.3 + 0.035 * Math.sin(flicker * 17) + 0.02 * Math.sin(flicker * 41)));
      const light = (c: number) => Math.max(0, Math.min(1, 1.15 - Math.hypot((c % COLS) - p.x, Math.floor(c / COLS) - p.y) / rad));

      if (sim.seen.size !== mapped) {
        mapped = sim.seen.size;
        walls = new Path2D();
        for (const c of sim.seen) {
          if (!since.has(c)) since.set(c, now);
          const x = (c % COLS) * CELL;
          const y = Math.floor(c / COLS) * CELL;
          const o = f.open[c]!;
          for (const [i, x0, y0, x1, y1] of [
            [0, x, y, x + CELL, y],
            [1, x + CELL, y, x + CELL, y + CELL],
            [2, x, y + CELL, x + CELL, y + CELL],
            [3, x, y, x, y + CELL],
          ] as const) {
            if (o & DIRS[i].bit) continue;
            walls.moveTo(x0, y0);
            walls.lineTo(x1, y1);
          }
        }
      }
      const scale = canvas.width / W;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const lit = (colors: readonly string[]) => {
        const l = ctx.createRadialGradient(px, py, 0, px, py, rad * 1.15 * CELL);
        FALL.forEach((at, i) => l.addColorStop(at, colors[i]!));
        return l;
      };

      // The floor you have seen, each square dropping in as the light first reaches it. The rest stays under the clouds of the backdrop.
      ctx.fillStyle = lit(FLOOR);
      ctx.beginPath();
      for (const [c, at] of since) {
        const grown = Math.min(1, (now - at) / 260);
        const size = CELL * (0.4 + 0.6 * (1 - (1 - grown) ** 3)) + 0.12;
        ctx.rect(cx(c) - size / 2, cy(c) - size / 2, size, size);
      }
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.beginPath();
      for (const c of since.keys()) if (((c % COLS) + Math.floor(c / COLS)) % 2) ctx.rect(cx(c) - CELL / 2, cy(c) - CELL / 2, CELL, CELL);
      ctx.fill();

      // Stairs down.
      if (sim.seen.has(f.exit)) {
        const x = cx(f.exit);
        const y = cy(f.exit);
        glow(ctx, x, y, 13 + Math.sin(now / 300) * 1.4, HUES.teal.a, 1);
        for (let i = 0; i < 3; i++) {
          const wide = 7.6 - i * 1.5;
          ctx.fillStyle = HUES.teal.lo;
          ctx.beginPath();
          ctx.roundRect(x - wide / 2, y - 3.1 + i * 2.3, wide, 2.3, 0.5);
          ctx.fill();
          ctx.fillStyle = ["#c8fff6", "#5ff0de", "#22cfcd"][i]!;
          ctx.beginPath();
          ctx.roundRect(x - wide / 2, y - 3.1 + i * 2.3, wide, 1.6, 0.5);
          ctx.fill();
        }
      }

      ctx.lineCap = "round";
      ctx.save();
      ctx.translate(0, 0.95);
      ctx.strokeStyle = lit(FOOT);
      ctx.lineWidth = 2;
      ctx.stroke(walls);
      ctx.restore();
      ctx.strokeStyle = lit(WALL);
      ctx.lineWidth = 1.7;
      ctx.stroke(walls);

      for (const c of f.flasks) {
        if (sim.got.has(c) || !sim.seen.has(c)) continue;
        const y = cy(c) + Math.sin(now / 500 + c) * 0.5;
        sunglow(ctx, cx(c), y, 8.5, "#ffd76a", 0.95);
        stamp(ctx, "lantern-flask", cx(c), y, 3.5, flask, 1.3);
      }
      for (const c of f.gems) {
        if (sim.got.has(c) || !sim.seen.has(c)) continue;
        const bright = 0.6 + 0.4 * light(c);
        const hue = PLAIN[c % PLAIN.length]!;
        ctx.globalAlpha = bright;
        glow(ctx, cx(c), cy(c), 6.5, hue.a, 0.8);
        gem(ctx, cx(c), cy(c) + Math.sin(now / 420 + c) * 0.5, 2.9, hue, Math.sin(now / 520 + c) * 0.2);
        ctx.globalAlpha = 1;
      }

      // The lantern, its flame leaning toward the stairs and sparks blowing that way.
      const size = 4.7;
      if (!sim.over) {
        glow(ctx, px, py, 13 + flare * 9, "#fff2b8", 0.9);
        for (let i = 0; i < 3; i++) {
          const run = (now / 900 + i / 3) % 1;
          ctx.globalAlpha = Math.sin(run * Math.PI);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(px + Math.cos(sim.lean) * (6.5 + run * 9), py + Math.sin(sim.lean) * (6.5 + run * 9), 0.95 - run * 0.4, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      stamp(ctx, "lantern-lamp", px, py, size, lamp, 1.5);
      if (!sim.over) {
        const tip = -Math.PI / 2 + Math.max(-1.1, Math.min(1.1, angleDiff(sim.lean, -Math.PI / 2))) * 0.9;
        const long = size * (0.6 + 0.3 * (sim.oil / MAX_OIL)) * (1 + 0.08 * Math.sin(flicker * 23));
        const by = py + size * 0.36;
        for (const [color, part] of [
          ["#ff7a1c", 1],
          ["#ffc02e", 0.76],
          ["#fffbe0", 0.44],
        ] as const) {
          const l = long * part;
          const tx = px + Math.cos(tip) * l * 1.35;
          const ty = by + Math.sin(tip) * l * 1.35;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(px + Math.cos(tip + 1.3) * l * 0.85, by + Math.sin(tip + 1.3) * l * 0.85, px, by + l * 0.24);
          ctx.quadraticCurveTo(px + Math.cos(tip - 1.3) * l * 0.85, by + Math.sin(tip - 1.3) * l * 0.85, tx, ty);
          ctx.fill();
        }
      } else {
        // A last curl of smoke.
        ctx.fillStyle = "#e2d3ff";
        for (let i = 0; i < 3; i++) {
          const run = (now / 1100 + i / 3) % 1;
          ctx.globalAlpha = (1 - run) * 0.8;
          ctx.beginPath();
          ctx.arc(px + Math.sin(run * 5 + i) * 1.4, py - 5 - run * 9, 0.8 + run * 1.5, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      fx.update(dt);
      fx.draw(ctx);
      // On the stairs the view closes round you, and opens again a floor down.
      const iris = sim.descend > 0 ? Math.max(0, sim.descend / 0.9 - 0.12) : opened;
      if (iris < 1) {
        ctx.fillStyle = HUES.violet.mid;
        ctx.beginPath();
        ctx.rect(-2, -2, W + 4, H + 4);
        ctx.arc(px, py, iris * iris * 170, 0, TAU, true);
        ctx.fill("evenodd");
      }
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0 || floats.list.length > 0 || ember > 0;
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
      />
      <div className={s.oil} data-low={(low && !over) || undefined}>
        <span className={s.name}>Oil</span>
        <span className={s.tube}>
          <span ref={oilRef} className={s.level} />
        </span>
      </div>
      <div
        className={`${a.room} ${s.room}`}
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
          const r = canvasRef.current!.getBoundingClientRect();
          const p = sim.pos;
          sim.queue(dirOf(e.clientX - (r.left + ((p.x + 0.5) / COLS) * r.width), e.clientY - (r.top + ((p.y + 0.5) / ROWS) * r.height)));
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className={`${k.stage} ${a.field} ${a.world} ${s.walls}`}>
          <div className={`${a.inner} ${s.stones}`}>
            <Cellar />
          </div>
          <div className={`${a.inner} ${s.cellar}`}>
            <canvas ref={canvasRef} className={a.canvas} data-testid="lantern-field" aria-label="Lantern. Walk the dark maze with arrow keys or swipes and find the stairs down before the oil runs out." />
          </div>
          {banner && (
            <div key={banner.k} className={a.banner}>
              <b>{banner.text}</b>
              <small>{banner.sub}</small>
            </div>
          )}
          {!started && !over && <span className={a.tapHint}>Swipe<span className={k.keys}> or use the arrow keys</span> to start</span>}
        </div>
      </div>
      <p className={k.hint}>The flame leans toward the stairs. Flasks of oil hide in dead ends.</p>
    </div>
  );
}

function angleDiff(from: number, to: number) {
  let d = from - to;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}
