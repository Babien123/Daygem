"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, Particles, Shake } from "@/games/kit/arcade";
import { runLoop } from "@/games/kit/arcade-loop";
import type { GameViewProps } from "@/platform/types";
import { DURATION, H, HR, MR, pilot, SINK_T, TiltSim, W, WT } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import t from "./Tilt.module.css";

const HOLE_COLS = ["#a497ff", "#5fd0b0", "#f08fb8", "#72b0f5", "#f3cf6a"];

export function TiltGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<TiltSim | null>(null);
  const keys = useRef(new Set<string>());
  const stick = useRef<{ ox: number; oy: number; x: number; y: number; id: number } | null>(null);
  const [stickView, setStickView] = useState<{ ox: number; oy: number; x: number; y: number } | null>(null);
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
    const floats = new Floaters();
    const shake = new Shake();
    const stopFit = fitCanvas(canvas);
    let wasStarted = false;
    let enter = 1;
    let roll = 0;
    const fell = { t: 0 };

    const stopLoop = runLoop((dt, now) => {
      // Input: keys win over the stick.
      const k = keys.current;
      const kx = (k.has("right") ? 1 : 0) - (k.has("left") ? 1 : 0);
      const ky = (k.has("down") ? 1 : 0) - (k.has("up") ? 1 : 0);
      const st = stick.current;
      if (kx || ky) sim.input(kx, ky);
      else if (st) sim.input((st.x - st.ox) / 34, (st.y - st.oy) / 34);
      else sim.input(0, 0);

      for (const e of sim.step(dt)) {
        if (e.kind === "knock") {
          fx.burst(e.x, e.y, 3 + Math.round(e.force * 6), "#cfc6ff", { speed: 20 + e.force * 30, size: 0.5 });
          shake.add(e.force * 0.25);
          sfx.tap();
        } else if (e.kind === "sink") {
          const col = HOLE_COLS[(e.index - 1) % HOLE_COLS.length]!;
          fx.ring(e.x, e.y, 16, col, 36, 0.7);
          fx.burst(e.x, e.y, 14, [col, "#ffffff"], { speed: 40, shape: 1 });
          floats.add(e.x, e.y - 7, `+${e.points}`, "#ffffff", 5);
          sfx.coin();
        } else if (e.kind === "lost") {
          fx.burst(e.x, e.y, 14, e.pit ? ["#ef6b6b", "#3a1c1f"] : ["#ef8a6b", "#ffffff"], { speed: 30, size: 0.8 });
          floats.add(e.x, e.y - 7, "−2 s", "#ef8a6b", 4.6);
          fell.t = 1;
          sfx.wrong();
          const f = fieldRef.current;
          if (f) {
            f.removeAttribute("data-hurt");
            void f.offsetWidth;
            f.setAttribute("data-hurt", "");
          }
        } else if (e.kind === "clear") {
          setBanner({ k: now, text: `Board ${e.board} clear`, sub: `+${e.bonus}` });
          sfx.solved();
          for (const hh of sim.board.holes) fx.burst(hh.x, hh.y, 8, HOLE_COLS, { speed: 50, shape: 1 });
        } else if (e.kind === "next") {
          setBoard(e.board);
          enter = 0;
          sfx.whoosh();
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
      enter = Math.min(1, enter + dt * 3.5);
      fell.t = Math.max(0, fell.t - dt * 2.5);
      roll += (Math.hypot(sim.vx, sim.vy) * dt) / MR;

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 1.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#0b0a12";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // The board leans: light slides toward the low side.
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);
      const e3 = 1 - Math.pow(1 - enter, 3);
      ctx.globalAlpha = e3;
      const lx = W / 2 + sim.tx * 30;
      const ly = H / 2 + sim.ty * 40;
      const bg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120);
      bg.addColorStop(0, "#211c38");
      bg.addColorStop(1, "#0f0d19");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Faint grid.
      ctx.strokeStyle = "rgba(164,151,255,0.05)";
      ctx.lineWidth = 0.3;
      for (let x = 10; x < W; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 10; y < H; y += 10) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      const b = sim.board;
      // Pits: dark voids with a red rim.
      for (const p of b.pits) {
        const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, HR);
        g.addColorStop(0, "#000000");
        g.addColorStop(0.8, "#12060a");
        g.addColorStop(1, "#5a2228");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, HR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(239,107,107,0.55)";
        ctx.lineWidth = 0.4;
        ctx.stroke();
      }
      // Holes: done ones are capped with a gem, the next one glows, later ones wait with their number.
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      b.holes.forEach((p, i) => {
        const col = HOLE_COLS[i % HOLE_COLS.length]!;
        if (i < sim.index) {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.85 * e3;
          ctx.beginPath();
          for (let k2 = 0; k2 < 6; k2++) {
            const an = (k2 / 6) * Math.PI * 2 + Math.PI / 6;
            ctx.lineTo(p.x + Math.cos(an) * HR * 0.9, p.y + Math.sin(an) * HR * 0.9);
          }
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.beginPath();
          ctx.arc(p.x - 1, p.y - 1, 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = e3;
          return;
        }
        const next = i === sim.index;
        if (next) {
          const pulse = 0.5 + 0.5 * Math.sin(now / 220);
          ctx.globalAlpha = (0.15 + pulse * 0.2) * e3;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(p.x, p.y, HR * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = e3;
        }
        const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, HR);
        g.addColorStop(0, "#000000");
        g.addColorStop(1, "#1a1726");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, HR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = next ? col : "rgba(244,241,255,0.22)";
        ctx.lineWidth = next ? 0.9 : 0.45;
        ctx.stroke();
        ctx.font = `800 ${next ? 4.4 : 3.6}px Bricolage Grotesque, system-ui, sans-serif`;
        ctx.fillStyle = next ? "#ffffff" : "rgba(244,241,255,0.45)";
        ctx.fillText(String(i + 1), p.x, p.y + 0.3);
      });
      // Start pad.
      ctx.strokeStyle = "rgba(244,241,255,0.12)";
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.arc(b.start.x, b.start.y, MR + 1.5, 0, Math.PI * 2);
      ctx.stroke();

      // Walls: raised crystal rails with a shadow on the low side.
      ctx.lineCap = "round";
      const shx = -sim.tx * 0.8 + 0.5;
      const shy = -sim.ty * 0.8 + 0.8;
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = WT;
      ctx.beginPath();
      for (const w of b.walls) {
        ctx.moveTo(w.x1 + shx, w.y1 + shy);
        ctx.lineTo(w.x2 + shx, w.y2 + shy);
      }
      ctx.stroke();
      ctx.strokeStyle = "#4b4180";
      ctx.beginPath();
      for (const w of b.walls) {
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
      }
      ctx.stroke();
      ctx.strokeStyle = "#8f84d8";
      ctx.lineWidth = 0.6;
      ctx.stroke();
      // Frame.
      ctx.strokeStyle = "#4b4180";
      ctx.lineWidth = WT;
      ctx.strokeRect(WT / 2, WT / 2, W - WT, H - WT);
      ctx.globalAlpha = 1;

      // Marble: a glassy sphere whose highlight stays put while a band rolls.
      const sink = sim.sink;
      const sk = sink ? Math.min(1, sink.t / SINK_T) : 0;
      const r = MR * (1 - sk * 0.65);
      if (sim.pause <= 0 || sink) {
        ctx.globalAlpha = 1 - sk * 0.6;
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath();
        ctx.arc(sim.x + 0.9 - sim.tx * 0.6, sim.y + 1.2 - sim.ty * 0.6, r, 0, Math.PI * 2);
        ctx.fill();
        const mg = ctx.createRadialGradient(sim.x - r * 0.35, sim.y - r * 0.4, r * 0.1, sim.x, sim.y, r);
        mg.addColorStop(0, "#ffffff");
        mg.addColorStop(0.45, "#d8d0ff");
        mg.addColorStop(1, "#7c6fd6");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(sim.x, sim.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(sim.x, sim.y, r, 0, Math.PI * 2);
        ctx.clip();
        const dir = Math.atan2(sim.vy, sim.vx);
        const off = Math.sin(roll) * r;
        ctx.strokeStyle = "rgba(108,95,208,0.55)";
        ctx.lineWidth = r * 0.28;
        ctx.beginPath();
        ctx.moveTo(sim.x + Math.cos(dir) * off - Math.sin(dir) * r, sim.y + Math.sin(dir) * off + Math.cos(dir) * r);
        ctx.lineTo(sim.x + Math.cos(dir) * off + Math.sin(dir) * r, sim.y + Math.sin(dir) * off - Math.cos(dir) * r);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        ctx.arc(sim.x - r * 0.38, sim.y - r * 0.42, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      if (fell.t > 0) {
        ctx.fillStyle = `rgba(239,107,107,${fell.t * 0.15})`;
        ctx.fillRect(0, 0, W, H);
      }
      // Clock along the bottom of the board.
      const left = sim.started ? sim.left / DURATION : 1;
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(WT * 2, H - WT * 0.5 - 0.6, W - WT * 4, 1.2);
      ctx.fillStyle = left < 0.12 ? "#ef8a6b" : "#a497ff";
      ctx.fillRect(WT * 2, H - WT * 0.5 - 0.6, (W - WT * 4) * left, 1.2);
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
    setStickView(null);
  };
  return (
    <div className={a.game} data-testid="tilt">
      <GameHud
        round={board}
        label="Board"
        prompt={over ? <span className={a.good}>Time!</span> : started ? <span className={secs <= 10 ? a.bad : undefined}>{secs} s left</span> : "Tilt to roll"}
        score={score}
        timer={null}
      />
      <div
        ref={fieldRef}
        className={a.field}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          const p = local(e);
          stick.current = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId };
          setStickView({ ox: p.x, oy: p.y, x: p.x, y: p.y });
        }}
        onPointerMove={(e) => {
          const s = stick.current;
          if (!s || s.id !== e.pointerId) return;
          const p = local(e);
          s.x = p.x;
          s.y = p.y;
          setStickView({ ox: s.ox, oy: s.oy, x: p.x, y: p.y });
        }}
        onPointerUp={endStick}
        onPointerCancel={endStick}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="tilt-field" aria-label="Tilt. Tilt the board to roll the marble into the numbered holes in order." />
        {stickView && (
          <span className={t.stick} style={{ left: stickView.ox, top: stickView.oy }} aria-hidden>
            <span
              className={t.knob}
              style={{
                transform: `translate(${Math.max(-34, Math.min(34, stickView.x - stickView.ox))}px, ${Math.max(-34, Math.min(34, stickView.y - stickView.oy))}px)`,
              }}
            />
          </span>
        )}
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {!started && !over && <span className={a.tapHint}>Drag anywhere to tilt · arrow keys</span>}
      </div>
      <p className={a.hint}>Sink 1, 2, 3… in order. Any other hole or a red pit costs 2 seconds.</p>
    </div>
  );
}
