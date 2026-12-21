"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, GEM_COLORS, Particles, Shake } from "@/games/kit/arcade";
import { runLoop, toWorld } from "@/games/kit/arcade-loop";
import type { GameViewProps } from "@/platform/types";
import { FEAR, H, HerdSim, pilot, ROUND_T, ROUNDS, SR, W, WR } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

const WISP_COLS = GEM_COLORS.filter((c) => c !== "#ef8a6b");

export function HerdGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<HerdSim | null>(null);
  const keys = useRef(new Set<string>());
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [count, setCount] = useState({ in: 0, total: 0 });
  const [active, setActive] = useState(false);
  const [over, setOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new HerdSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const stopFit = fitCanvas(canvas);
    const trails = new Map<number, { x: number; y: number }[]>();
    const grass: { x: number; y: number; h: number; p: number }[] = [];
    for (let i = 0; i < 90; i++) grass.push({ x: ((i * 53) % 97) + 1.5, y: ((i * 89) % 137) + 1.5, h: 1.2 + ((i * 7) % 5) * 0.35, p: i * 0.7 });
    let shown = { in: -1, total: -1, active: false };
    let ring = 0;

    const stopLoop = runLoop((dt, now) => {
      const k = keys.current;
      sim.keys((k.has("right") ? 1 : 0) - (k.has("left") ? 1 : 0), (k.has("down") ? 1 : 0) - (k.has("up") ? 1 : 0));
      for (const e of sim.step(dt)) {
        if (e.kind === "pen") {
          const m = sim.meadow.pen;
          fx.ring(m.x, m.y, 18, "#5fd0b0", 40, 0.6);
          fx.burst(e.x, e.y, 10, ["#5fd0b0", "#ffffff"], { speed: 30, shape: 1, size: 0.8 });
          floats.add(m.x, m.y - m.r - 4, `+${e.points}`, "#ffffff", 4.8);
          ring = 1;
          if (e.left === 0) sfx.sparkle();
          else sfx.coin();
        } else if (e.kind === "lost") {
          fx.burst(e.x, e.y, 16, ["#ef6b6b", "#3a1c1f", "#f4f1ff"], { speed: 25, size: 0.8 });
          shake.add(0.3);
          sfx.wrong();
          const f = fieldRef.current;
          if (f) {
            f.removeAttribute("data-hurt");
            void f.offsetWidth;
            f.setAttribute("data-hurt", "");
          }
        } else if (e.kind === "round") {
          const all = e.penned === e.total;
          setBanner({ k: now, text: all ? "All in!" : `${e.penned} of ${e.total} in`, sub: all ? `+${e.bonus} bonus` : e.round < ROUNDS ? "Next meadow" : "Last meadow" });
          if (all) sfx.solved();
          else sfx.timeUp();
        } else if (e.kind === "next") {
          setRound(e.round);
          trails.clear();
          sfx.whoosh();
        } else if (e.kind === "over") {
          setOver(true);
        }
      }
      const inPen = sim.wisps.filter((w) => w.state === "penned").length;
      const act = sim.started && sim.pause <= 0 && !sim.over;
      if (inPen !== shown.in || sim.wisps.length !== shown.total || act !== shown.active) {
        shown = { in: inPen, total: sim.wisps.length, active: act };
        setCount({ in: inPen, total: sim.wisps.length });
        setActive(act);
        if (act) setStarted(true);
      }
      setScore(sim.score);
      const pt = pilot(sim);
      canvas.dataset.pilot = pt ? `${pt.x.toFixed(1)},${pt.y.toFixed(1)}` : "";
      canvas.dataset.round = String(sim.meadow.n);
      ring = Math.max(0, ring - dt * 2);

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 1.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, "#0d1520");
      bg.addColorStop(1, "#0a0d14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);
      const m = sim.meadow;

      // Grass that sways, and leans away from the lantern.
      ctx.strokeStyle = "rgba(95,208,176,0.16)";
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      for (const g of grass) {
        const d = Math.hypot(g.x - sim.x, g.y - sim.y);
        const push = d < 14 ? ((g.x - sim.x) / (d || 1)) * (1 - d / 14) * 1.4 : 0;
        const sway = Math.sin(now / 900 + g.p) * 0.5 + push;
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(g.x + sway, g.y - g.h);
      }
      ctx.stroke();

      // The lantern's reach: where wisps get nervous.
      const lg = ctx.createRadialGradient(sim.x, sim.y, 1, sim.x, sim.y, FEAR);
      lg.addColorStop(0, "rgba(243,207,106,0.2)");
      lg.addColorStop(0.7, "rgba(243,207,106,0.06)");
      lg.addColorStop(1, "rgba(243,207,106,0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(sim.x, sim.y, FEAR, 0, Math.PI * 2);
      ctx.fill();

      // Hollows.
      for (const ho of m.hollows) {
        const g = ctx.createRadialGradient(ho.x, ho.y, 0.5, ho.x, ho.y, ho.r);
        g.addColorStop(0, "#000000");
        g.addColorStop(0.75, "#0a0406");
        g.addColorStop(1, "#4a1b22");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ho.x, ho.y, ho.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(ho.x, ho.y);
        ctx.rotate(now / 1600);
        ctx.strokeStyle = "rgba(239,107,107,0.5)";
        ctx.lineWidth = 0.5;
        ctx.setLineDash([2, 2.5]);
        ctx.beginPath();
        ctx.arc(0, 0, ho.r + 0.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      // The ring.
      const pen = m.pen;
      ctx.fillStyle = `rgba(95,208,176,${0.07 + ring * 0.12})`;
      ctx.beginPath();
      ctx.arc(pen.x, pen.y, pen.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(pen.x, pen.y);
      ctx.rotate(-now / 2600);
      ctx.shadowColor = "#5fd0b0";
      ctx.shadowBlur = 8 + ring * 8;
      ctx.strokeStyle = "#5fd0b0";
      ctx.lineWidth = 0.9 + ring * 0.6;
      ctx.setLineDash([3.2, 1.6]);
      ctx.beginPath();
      ctx.arc(0, 0, pen.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
      ctx.restore();
      // Rocks: dark crystal boulders.
      for (const rk of m.rocks) {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath();
        ctx.ellipse(rk.x + 1, rk.y + 1.5, rk.r, rk.r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2c2546";
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const an = (i / 7) * Math.PI * 2 + rk.x;
          const rr = rk.r * (0.88 + 0.12 * Math.sin(i * 2.3 + rk.y));
          ctx.lineTo(rk.x + Math.cos(an) * rr, rk.y + Math.sin(an) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#5a4f8c";
        ctx.lineWidth = 0.5;
        ctx.stroke();
        ctx.fillStyle = "rgba(164,151,255,0.18)";
        ctx.beginPath();
        ctx.moveTo(rk.x - rk.r * 0.5, rk.y - rk.r * 0.3);
        ctx.lineTo(rk.x, rk.y - rk.r * 0.75);
        ctx.lineTo(rk.x + rk.r * 0.3, rk.y - rk.r * 0.2);
        ctx.fill();
      }

      // Wisps.
      for (const w of sim.wisps) {
        const col = WISP_COLS[w.id % WISP_COLS.length]!;
        let tr = trails.get(w.id);
        if (!tr) trails.set(w.id, (tr = []));
        if (w.state === "lost") {
          const k2 = Math.max(0, 1 - w.st * 1.6);
          if (k2 <= 0) continue;
          ctx.globalAlpha = k2;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(w.x, w.y, WR * k2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          continue;
        }
        tr.push({ x: w.x, y: w.y });
        if (tr.length > 8) tr.shift();
        for (let i = 0; i < tr.length; i++) {
          ctx.globalAlpha = (i / tr.length) * 0.25;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(tr[i]!.x, tr[i]!.y, WR * (0.3 + (i / tr.length) * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        const d = Math.hypot(w.x - sim.x, w.y - sim.y);
        const scared = w.state === "free" && d < FEAR ? 1 - d / FEAR : 0;
        const bob = Math.sin(now / 260 + w.id * 1.7) * 0.4;
        ctx.globalAlpha = 0.25 + scared * 0.25;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(w.x, w.y + bob, WR * (2 + scared * 0.8), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowColor = col;
        ctx.shadowBlur = 6;
        ctx.fillStyle = "#f4f1ff";
        ctx.beginPath();
        ctx.arc(w.x, w.y + bob, WR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Two little eyes that look away from the lantern when scared.
        const look = Math.atan2(w.y - sim.y, w.x - sim.x);
        const ex = Math.cos(look) * 0.5 * (w.state === "free" ? 1 : 0);
        const ey = Math.sin(look) * 0.5 * (w.state === "free" ? 1 : 0);
        ctx.fillStyle = "#1a1530";
        const es = scared > 0.4 ? 0.42 : 0.32;
        ctx.beginPath();
        ctx.arc(w.x - 0.75 + ex, w.y + bob - 0.2 + ey, es, 0, Math.PI * 2);
        ctx.arc(w.x + 0.75 + ex, w.y + bob - 0.2 + ey, es, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shepherd: a lantern bearer.
      ctx.shadowColor = "#f3cf6a";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#f3cf6a";
      ctx.beginPath();
      ctx.arc(sim.x, sim.y, SR * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,246,220,0.85)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(sim.x, sim.y, SR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#fff6dc";
      ctx.beginPath();
      ctx.arc(sim.x, sim.y, SR * 0.3, 0, Math.PI * 2);
      ctx.fill();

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
      const total = sim.penned + sim.missed;
      onFinish({
        score: sim.score,
        rounds: [{ points: sim.score, quality: total ? sim.penned / Math.max(1, sim.penned + sim.missed) : 0 }],
        durationMs: Math.round(performance.now() - gameStart.current),
        perfect: sim.missed === 0,
      });
    }, 1200);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const move = (e: React.PointerEvent) => {
    const p = toWorld(e, e.currentTarget, W, H);
    simRef.current?.point(p.x, p.y);
  };
  return (
    <div className={a.game} data-testid="herd">
      <GameHud
        round={round}
        rounds={ROUNDS}
        label="Meadow"
        prompt={over ? <span className={a.good}>All meadows done</span> : started ? `${count.in} of ${count.total} in the ring` : "Move to herd the wisps"}
        score={score}
        timer={active ? { key: `r${round}`, ms: ROUND_T * 1000 } : null}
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
          move(e);
        }}
        onPointerMove={(e) => {
          // Mouse: follow the cursor. Touch / pen: follow while the finger is down.
          if (e.pointerType === "mouse" || e.buttons) move(e);
        }}
      >
        <canvas ref={canvasRef} className={a.canvas} data-testid="herd-field" aria-label="Herd. Move your lantern to drive the wisps into the glowing ring." />
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {!started && !over && <span className={a.tapHint}>Drag your lantern behind them · arrow keys</span>}
      </div>
      <p className={a.hint}>Wisps shy away from your light. Circle behind them and push them into the ring.</p>
    </div>
  );
}
