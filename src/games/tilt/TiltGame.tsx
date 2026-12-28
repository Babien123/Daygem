"use client";

import { useEffect, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, glow, orb, Particles, Shake, stamp } from "@/games/kit/arcade";
import { hurtFlash, runLoop } from "@/games/kit/arcade-loop";
import k from "@/games/kit/Stage.module.css";
import { Tail } from "@/games/kit/tail";
import type { GameViewProps } from "@/platform/types";
import { CELL, DURATION, H, HR, MR, pilot, SINK_T, TiltSim, W, WT } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import { Table } from "./Table";
import s from "./Tilt.module.css";

const TAU = Math.PI * 2;
const { green: GREEN, gold: GOLD, ruby: RUBY } = HUES;
/** The board changes colour from one to the next; the marble stays orange, so never a warm one. */
const FACES = [HUES.blue, HUES.violet, HUES.teal, HUES.indigo, HUES.orchid, HUES.ice];
/** The canvas reaches this much outside the board on every side, for the walls' height and the sparks. In Tilt.module.css too. */
const OVER = 0.04;
/** How far, in pixels, you drag for the steepest tilt. */
const PULL = 34;

/** The stripe round the marble: points on a ring, turned as it rolls so you see it roll. */
const RING = Array.from({ length: 30 }, (_, i) => [Math.cos((i / 30) * TAU), Math.sin((i / 30) * TAU) * 0.8, Math.sin((i / 30) * TAU) * 0.6] as [number, number, number]);

function marble(g: CanvasRenderingContext2D) {
  const l = g.createRadialGradient(-0.34, -0.42, 0.04, 0, 0, 1.04);
  l.addColorStop(0, "#fff0d8");
  l.addColorStop(0.35, "#ffbd74");
  l.addColorStop(0.72, "#ff7a36");
  l.addColorStop(1, "#d8402c");
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.fill();
}

export function TiltGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLSpanElement>(null);
  const looseRef = useRef<SVGGElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const ouchRef = useRef<HTMLSpanElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const simRef = useRef<TiltSim | null>(null);
  const keys = useRef(new Set<string>());
  const stick = useRef<{ ox: number; oy: number; x: number; y: number; id: number } | null>(null);
  const [grip, setGrip] = useState<{ x: number; y: number } | null>(null);
  const [score, setScore] = useState(0);
  const [board, setBoard] = useState(1);
  const [over, setOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [secs, setSecs] = useState(DURATION);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new TiltSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters(0);
    const shake = new Shake();
    const tail = new Tail(380);
    const stopFit = fitCanvas(canvas);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let wasStarted = false;
    let entered = 1;
    const ring = RING.map((p) => [...p] as [number, number, number]);

    const stopLoop = runLoop((dt, now) => {
      // Keys win over the finger.
      const held = keys.current;
      const kx = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
      const ky = (held.has("down") ? 1 : 0) - (held.has("up") ? 1 : 0);
      const st = stick.current;
      if (kx || ky) sim.input(kx, ky);
      else if (st) sim.input((st.x - st.ox) / PULL, (st.y - st.oy) / PULL);
      else sim.input(0, 0);

      for (const e of sim.step(dt)) {
        if (e.kind === "knock") {
          fx.burst(e.x, e.y, 4 + Math.round(e.force * 8), ["#ffffff", "#bdeaff"], { speed: 24 + e.force * 34, size: 0.8 });
          shake.add(e.force * 0.25);
          sfx.tap();
        } else if (e.kind === "sink") {
          fx.ring(e.x, e.y, 20, "#c6ffe0", 40, 1);
          fx.burst(e.x, e.y, 22, [GOLD.a, "#ffffff", GREEN.a], { speed: 50, shape: 1, size: 1.3 });
          floats.add(Math.max(12, Math.min(W - 12, e.x)), e.y - 9, `+${e.points}`, "#ffffff", 8);
          sfx.coin();
        } else if (e.kind === "lost") {
          fx.burst(e.x, e.y, 18, ["#ff8fa6", "#ffffff"], { speed: 36, size: 1.1 });
          floats.add(Math.max(12, Math.min(W - 12, e.x)), e.y - 9, "−2 s", "#ffd3da", 8);
          sfx.wrong();
          hurtFlash(ouchRef.current);
        } else if (e.kind === "clear") {
          setBanner({ k: now, text: `Board ${e.board} clear`, sub: `+${e.bonus}` });
          sfx.solved();
          for (const p of sim.board.holes) fx.burst(p.x, p.y, 14, [GOLD.a, "#ffffff", GREEN.a, HUES.pink.a], { speed: 60, shape: 1, size: 1.5 });
        } else if (e.kind === "next") {
          setBoard(e.board);
          entered = 0;
          tail.clear();
          sfx.whoosh();
        } else if (e.kind === "back") {
          tail.clear();
        } else if (e.kind === "over") {
          setOver(true);
          sfx.timeUp();
        }
      }
      if (sim.started !== wasStarted) {
        wasStarted = sim.started;
        setStarted(true);
      }
      setScore(sim.score);
      setSecs(Math.ceil(sim.left));
      const [px, py] = pilot(sim);
      canvas.dataset.pilot = `${px.toFixed(2)},${py.toFixed(2)}`;
      canvas.dataset.index = String(sim.index);
      canvas.dataset.board = String(sim.board.n);

      // The whole tray leans the way you tilt it, and turns over between boards.
      entered = Math.min(1, entered + dt * 2.8);
      const flip = still ? 0 : sim.pause > 0 && sim.pause < 0.3 ? (1 - sim.pause / 0.3) * 90 : -90 * (1 - entered) ** 2;
      if (trayRef.current) trayRef.current.style.transform = `perspective(900px) rotateX(${(-sim.ty * 11).toFixed(2)}deg) rotateY(${(sim.tx * 11 + flip).toFixed(2)}deg)`;
      if (baseRef.current) baseRef.current.style.transform = `translate(${(-sim.tx * 6).toFixed(1)}px, ${(10 - sim.ty * 6).toFixed(1)}px)`;
      // On a computer the marbles on the table roll a little with it.
      if (looseRef.current) looseRef.current.style.transform = `translate(${(sim.tx * 1.7).toFixed(2)}px, ${(sim.ty * 1.7).toFixed(2)}px)`;
      if (clockRef.current) clockRef.current.style.transform = `scaleX(${(sim.started ? sim.left / DURATION : 1).toFixed(4)})`;

      const scale = canvas.width / (W * (1 + OVER * 2));
      const [jx, jy] = shake.offset(dt, 1.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (W * OVER + jx) * scale, (H * OVER + jy) * scale);

      // Light that slides over the board toward the low side.
      const lx = W / 2 + sim.tx * 42;
      const ly = H * 0.42 + sim.ty * 54;
      const lamp = ctx.createRadialGradient(lx, ly, 0, lx, ly, 74);
      lamp.addColorStop(0, "rgba(255,255,255,0.4)");
      lamp.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, W, H);

      const b = sim.board;
      const face = FACES[(b.n - 1) % FACES.length]!;
      const well = (x: number, y: number, r: number, inside: string, wall: string) => {
        ctx.fillStyle = wall;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = inside;
        ctx.beginPath();
        ctx.arc(x - sim.tx * 1.4, y + 1.2 - sim.ty * 1.4, r * 0.96, 0, TAU);
        ctx.fill();
        ctx.restore();
      };
      const edge = (x: number, y: number, r: number, color: string, wide: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.stroke();
      };
      for (const p of b.pits) {
        glow(ctx, p.x, p.y, HR * (1.9 + 0.16 * Math.sin(now / 260 + p.x)), "#ff5a7c", 0.8);
        well(p.x, p.y, HR, "#8d0f34", "#c8234e");
        edge(p.x, p.y, HR, "#ff8fa6", 0.8);
        ctx.strokeStyle = "#ff8fa6";
        ctx.lineWidth = 0.9;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (const d of [-1, 1]) {
          ctx.moveTo(p.x - 1.3, p.y - 1.3 * d);
          ctx.lineTo(p.x + 1.3, p.y + 1.3 * d);
        }
        ctx.stroke();
      }
      // Holes: a green light round the next one, the later ones wait, and the ones you have done are filled with gold.
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      b.holes.forEach((p, i) => {
        if (i < sim.index) {
          orb(ctx, p.x, p.y, HR, GOLD);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.1;
          ctx.lineCap = ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(p.x - 1.7, p.y + 0.2);
          ctx.lineTo(p.x - 0.4, p.y + 1.6);
          ctx.lineTo(p.x + 1.9, p.y - 1.3);
          ctx.stroke();
          return;
        }
        const next = i === sim.index;
        if (next) {
          const beat = (now / 1100) % 1;
          glow(ctx, p.x, p.y, HR * (2.7 + 0.25 * Math.sin(now / 220)), "#8dffc4", 0.95);
          ctx.globalAlpha = 1 - beat;
          edge(p.x, p.y, HR + beat * 6, "#d6ffe8", 0.8);
          ctx.globalAlpha = 1;
        }
        well(p.x, p.y, HR, next ? "#067a50" : face.lo, next ? "#14b077" : face.mid);
        edge(p.x, p.y, HR, next ? "#d6ffe8" : `rgba(${face.tint},0.85)`, next ? 1.1 : 0.7);
        ctx.font = `800 ${next ? 5.4 : 4.6}px Bricolage Grotesque, system-ui, sans-serif`;
        ctx.fillStyle = next ? "#ffffff" : `rgb(${face.tint})`;
        ctx.fillText(String(i + 1), p.x, p.y + 0.4);
      });
      edge(b.start.x, b.start.y, MR + 1.7, `rgba(${face.tint},0.55)`, 0.5);

      // Walls of ice, stacked up from the board to their lit top: they lean with the tray.
      const rails = new Path2D();
      const rim = (v: number, max: number) => Math.max(WT / 2, Math.min(max - WT / 2, v));
      for (const w of b.walls) {
        rails.moveTo(rim(w.x1, W), rim(w.y1, H));
        rails.lineTo(rim(w.x2, W), rim(w.y2, H));
      }
      rails.roundRect(WT / 2, WT / 2, W - WT, H - WT, 3.4);
      ctx.lineCap = ctx.lineJoin = "round";
      const rail = (dx: number, dy: number, color: string | CanvasGradient, wide: number) => {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.strokeStyle = color;
        ctx.lineWidth = wide;
        ctx.stroke(rails);
        ctx.restore();
      };
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, W, H, 4.4);
      ctx.clip();
      ctx.globalAlpha = 0.5;
      rail(1 - sim.tx * 2.6, 2.6 - sim.ty * 2.6, face.lo, WT * 1.1);
      ctx.restore();
      const topX = sim.tx * 1.7;
      const topY = sim.ty * 1.7 - 1.5;
      for (let i = 0; i < 5; i++) rail((topX * i) / 5, (topY * i) / 5, "#2a7fd0", WT);
      const ice = ctx.createLinearGradient(0, 0, W, H);
      ice.addColorStop(0, "#ffffff");
      ice.addColorStop(0.45, "#b9efff");
      ice.addColorStop(1, "#6cc4f4");
      rail(topX, topY, ice, WT);
      rail(topX - 0.2, topY - 0.45, "rgba(255,255,255,0.9)", 0.6);

      // The marble.
      const sink = sim.sink;
      const down = sink ? Math.min(1, sink.t / SINK_T) : 0;
      if (sim.pause <= 0 || sink) {
        const r = MR * (1 - down * 0.62);
        const speed = Math.hypot(sim.vx, sim.vy);
        if (!sink && speed > 8) tail.push(sim.x, sim.y, now);
        else tail.push(sim.x, sim.y, now - 60);
        tail.draw(ctx, "#ffffff", MR * 0.95, 0.3, true);
        tail.draw(ctx, "#fff0d8", MR * 0.5, 0.5, true);
        if (!sink && speed > 0.5) {
          // Turn the stripe about the axis it rolls round.
          const turn = (speed * dt) / MR;
          const ux = sim.vx / speed;
          const uy = sim.vy / speed;
          const cos = Math.cos(turn);
          const sin = Math.sin(turn);
          for (const p of ring) {
            const ahead = p[0] * ux + p[1] * uy;
            const next = ahead * cos + p[2] * sin;
            p[2] = p[2] * cos - ahead * sin;
            p[0] += (next - ahead) * ux;
            p[1] += (next - ahead) * uy;
          }
        }
        const mx = sim.x + topX * 0.5 * (1 - down);
        const my = sim.y + topY * 0.5 * (1 - down);
        ctx.globalAlpha = 0.45 * (1 - down);
        ctx.fillStyle = face.lo;
        ctx.beginPath();
        ctx.arc(sim.x + 1 - sim.tx * 1.8, sim.y + 1.8 - sim.ty * 1.8, r, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        stamp(ctx, "tilt-marble", mx, my, r, marble, 1.06);
        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, TAU);
        ctx.clip();
        ctx.strokeStyle = "rgba(255,246,224,0.9)";
        ctx.lineWidth = r * 0.36;
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= ring.length; i++) {
          const p = ring[i % ring.length]!;
          if (p[2] < -0.05) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(mx + p[0] * r, my + p[1] * r);
          else ctx.moveTo(mx + p[0] * r, my + p[1] * r);
          pen = true;
        }
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(mx - r * 0.38, my - r * 0.46, r * 0.24, r * 0.15, -0.7, 0, TAU);
        ctx.fill();
      }

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [seed]);

  useEffect(() => {
    const map: Record<string, string> = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down" };
    const down = (e: KeyboardEvent) => {
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      keys.current.add(d);
    };
    const up = (e: KeyboardEvent) => {
      const d = map[e.key];
      if (d) keys.current.delete(d);
    };
    const blur = () => keys.current.clear();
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
      onFinish({
        score: sim.score,
        rounds: [{ points: sim.score, quality: Math.min(1, sim.holesSunk / 24) }],
        durationMs: Math.round(performance.now() - gameStart.current),
        perfect: sim.misses === 0 && sim.boardsCleared >= 3,
      });
    }, 1400);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const local = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const endStick = () => {
    stick.current = null;
    setGrip(null);
  };
  const face = FACES[(board - 1) % FACES.length]!;
  return (
    <div className={a.game} data-testid="tilt">
      <GameHud
        round={board}
        label="Board"
        prompt={over ? <span className={a.good}>Time!</span> : started ? <span className={secs <= 10 ? a.bad : undefined}>{secs} s left</span> : "Tilt to roll"}
        score={score}
      />
      <div className={s.clock} data-low={(secs <= 10 && !over) || undefined}>
        <span ref={clockRef} />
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
          const p = local(e);
          stick.current = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId };
          setGrip(p);
        }}
        onPointerMove={(e) => {
          const st = stick.current;
          if (!st || st.id !== e.pointerId) return;
          const p = local(e);
          st.x = p.x;
          st.y = p.y;
          const far = Math.max(1, Math.hypot(p.x - st.ox, p.y - st.oy) / PULL);
          if (knobRef.current) knobRef.current.style.transform = `translate(${((p.x - st.ox) / far).toFixed(1)}px, ${((p.y - st.oy) / far).toFixed(1)}px)`;
        }}
        onPointerUp={endStick}
        onPointerCancel={endStick}
      >
        <div className={`${k.stage} ${a.field} ${a.world} ${s.table}`}>
          <div className={a.inner}>
            <Table marbles={looseRef} className={s.loose} />
          </div>
        </div>
        <div ref={trayRef} className={`${a.field} ${s.tray}`} style={{ "--face-hi": face.a, "--face": face.b, "--face-lo": face.lo, "--face-tint": face.tint } as React.CSSProperties}>
          <span ref={baseRef} className={s.base} />
          <span className={s.face} />
          <canvas ref={canvasRef} className={`${a.canvas} ${s.glass}`} data-testid="tilt-field" aria-label="Tilt. Tilt the board to roll the marble into the numbered holes in order." />
          <span ref={ouchRef} className={s.ouch} />
          {!started && !over && (
            <span className={a.tapHint}>
              Drag anywhere to tilt<span className={k.keys}> · arrow keys</span>
            </span>
          )}
        </div>
        {banner && (
          <div key={banner.k} className={`${a.banner} ${s.banner}`}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {grip && !over && (
          <span className={s.stick} style={{ left: grip.x, top: grip.y }} aria-hidden>
            <span ref={knobRef} className={s.knob} />
          </span>
        )}
      </div>
      <p className={k.hint}>Sink 1, 2, 3… in order. Any other hole or a red pit costs 2 seconds.</p>
    </div>
  );
}
