"use client";

import { useEffect, useRef, useState } from "react";
import { HUES, type Hue } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, glow, orb, Particles, Shake, stamp, sunglow, wideView } from "@/games/kit/arcade";
import { hurtFlash, runLoop, toWorld } from "@/games/kit/arcade-loop";
import { Canopy, plant } from "@/games/kit/Canopy";
import k from "@/games/kit/Stage.module.css";
import { Tail } from "@/games/kit/tail";
import type { GameViewProps } from "@/platform/types";
import { type Circle, FEAR, H, HerdSim, pilot, ROUND_T, ROUNDS, SR, W, WR } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Herd.module.css";

const TAU = Math.PI * 2;
const GOLD = HUES.gold;
/** The lantern is gold, so no wisp is. */
const WISPS = [HUES.pink, HUES.violet, HUES.orange, HUES.lime];
/** Scattered, but the same every time. */
const spread = (i: number, salt: number) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const TUFTS = Array.from({ length: 54 }, (_, i) => ({ x: 3 + spread(i, 1) * 94, y: 6 + spread(i, 2) * 131, h: 2.6 + spread(i, 3) * 2.2, p: i * 0.7 }));
const FLOWERS = Array.from({ length: 22 }, (_, i) => ({ x: 4 + spread(i, 4) * 92, y: 5 + spread(i, 5) * 130, r: 0.55 + spread(i, 6) * 0.35, color: ["#ffffff", "#ffd3ea", "#ffe9a0"][i % 3]! }));

/** The meadow is a clearing: on a computer you see the wood round it. */
const WOOD = plant(31, 3, 3);
const LEAVES = [["#0b7a9c", "#17a3b8", "#5fdcd8"], ["#0f63b4", "#2a8fe0", "#79c6fb"], ["#0a8a86", "#1cb89f", "#7cebc2"]] as const;

type Mood = "calm" | "scared" | "home";
/** A wisp's head: a white ball in its own colour's light. Eyes wide when the lantern is near, shut and smiling in the ring. */
const face = (hue: Hue, mood: Mood) => (g: CanvasRenderingContext2D) => {
  g.fillStyle = hue.lo;
  g.globalAlpha = 0.5;
  g.beginPath();
  g.arc(0, 0.14, 1.04, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
  const l = g.createRadialGradient(-0.35, -0.45, 0.08, 0, 0, 1.15);
  l.addColorStop(0, "#ffffff");
  l.addColorStop(0.5, `rgb(${hue.tint})`);
  l.addColorStop(1, hue.a);
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 1, 0, TAU);
  g.fill();
  g.lineCap = "round";
  g.lineWidth = 0.15;
  for (const x of [-0.36, 0.36]) {
    g.fillStyle = g.strokeStyle = "#321a6e";
    g.beginPath();
    if (mood === "home") {
      g.arc(x, 0.02, 0.2, Math.PI, 0);
      g.stroke();
    } else {
      const big = mood === "scared" ? 1.3 : 1;
      g.ellipse(x, -0.08, 0.18 * big, 0.23 * big, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x + 0.06, -0.17, 0.085 * big, 0, TAU);
      g.fill();
    }
  }
  g.fillStyle = "#321a6e";
  g.beginPath();
  if (mood === "scared") {
    g.ellipse(0, 0.5, 0.13, 0.17, 0, 0, TAU);
    g.fill();
  } else {
    g.arc(0, 0.22, 0.24, 0.4, Math.PI - 0.4);
    g.stroke();
  }
};

export function HerdGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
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
    const floats = new Floaters(0);
    const shake = new Shake();
    const stopFit = fitCanvas(canvas);
    const tails = new Map<number, Tail>();
    let shown = { in: -1, total: -1, active: false };
    let ring = 0;

    /** A boulder of cut crystal: a thick foot, a body, and a lit top a little off centre. */
    const rock = (rk: Circle) => {
      const outline = (r: number, dx: number, dy: number) => {
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const at = (i / 7) * TAU + rk.x;
          const rr = r * (0.9 + 0.1 * Math.sin(i * 2.3 + rk.y));
          ctx.lineTo(rk.x + dx + Math.cos(at) * rr, rk.y + dy + Math.sin(at) * rr);
        }
        ctx.closePath();
      };
      ctx.lineJoin = "round";
      ctx.fillStyle = "rgba(6,42,96,0.4)";
      outline(rk.r * 1.08, 0.6, 2.6);
      ctx.fill();
      ctx.fillStyle = HUES.indigo.lo;
      outline(rk.r, 0, 1.5);
      ctx.fill();
      ctx.fillStyle = HUES.indigo.b;
      outline(rk.r, 0, 0);
      ctx.fill();
      ctx.strokeStyle = `rgb(${HUES.indigo.tint})`;
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.fillStyle = HUES.indigo.a;
      outline(rk.r * 0.62, -rk.r * 0.12, -rk.r * 0.16);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.ellipse(rk.x - rk.r * 0.34, rk.y - rk.r * 0.42, rk.r * 0.2, rk.r * 0.1, -0.6, 0, TAU);
      ctx.fill();
    };

    const stopLoop = runLoop((dt, now) => {
      const held = keys.current;
      sim.keys((held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0), (held.has("down") ? 1 : 0) - (held.has("up") ? 1 : 0));
      for (const e of sim.step(dt)) {
        if (e.kind === "pen") {
          const m = sim.meadow.pen;
          fx.ring(m.x, m.y, 22, "#9dffd4", 52, 0.9);
          fx.burst(e.x, e.y, 14, [HUES.green.a, "#ffffff"], { speed: 40, shape: 1, size: 1.1 });
          // Side by side when several go in at once.
          floats.add(Math.max(20, Math.min(W - 20, m.x)) + ((sim.penned % 3) - 1) * 11, Math.max(10, m.y - m.r - 4), `+${e.points}`, "#ffffff", 7);
          ring = 1;
          if (e.left === 0) sfx.sparkle();
          else sfx.coin();
        } else if (e.kind === "lost") {
          fx.burst(e.x, e.y, 18, [HUES.ruby.a, "#ffffff"], { speed: 34, size: 1 });
          shake.add(0.3);
          sfx.wrong();
          hurtFlash(worldRef.current);
        } else if (e.kind === "round") {
          const all = e.penned === e.total;
          setBanner({ k: now, text: all ? "All in!" : `${e.penned} of ${e.total} in`, sub: all ? `+${e.bonus} bonus` : e.round < ROUNDS ? "Next meadow" : "Last meadow" });
          if (all) {
            fx.ring(sim.meadow.pen.x, sim.meadow.pen.y, 34, "#ffe27a", 78, 1.2);
            sfx.solved();
          } else sfx.timeUp();
        } else if (e.kind === "next") {
          setRound(e.round);
          tails.clear();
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

      const { scale, side: beside } = wideView(canvas, W, H);
      const [ox, oy] = shake.offset(dt, 1.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (beside + ox) * scale, oy * scale);
      const m = sim.meadow;

      // Flowers, and grass that sways and leans away from the lantern.
      for (const f of FLOWERS) {
        ctx.fillStyle = f.color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const at = (i / 5) * TAU + f.x;
          ctx.moveTo(f.x + Math.cos(at) * f.r + f.r * 0.62, f.y + Math.sin(at) * f.r);
          ctx.arc(f.x + Math.cos(at) * f.r, f.y + Math.sin(at) * f.r, f.r * 0.62, 0, TAU);
        }
        ctx.fill();
        ctx.fillStyle = GOLD.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.6, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(134,236,240,0.55)";
      ctx.lineWidth = 0.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const g of TUFTS) {
        const d = Math.hypot(g.x - sim.x, g.y - sim.y);
        const push = d < 16 ? ((g.x - sim.x) / (d || 1)) * (1 - d / 16) * 2.4 : 0;
        const sway = Math.sin(now / 900 + g.p) * 0.6 + push;
        for (const [side, tall] of [
          [-1.3, 0.62],
          [0, 1],
          [1.2, 0.7],
        ] as const) {
          ctx.moveTo(g.x + side * 0.25, g.y);
          ctx.quadraticCurveTo(g.x + side * 0.3, g.y - g.h * tall * 0.6, g.x + side + sway * tall, g.y - g.h * tall);
        }
      }
      ctx.stroke();

      // The lantern's light, as far as wisps feel it. Pale blue with a warm heart: gold light on a blue meadow goes grey.
      glow(ctx, sim.x, sim.y, FEAR * 1.12, "#b8f2ff", 0.6);
      sunglow(ctx, sim.x, sim.y, SR * 4.4, "#ffd760", 0.8);
      // White: gold this thin over the water is khaki.
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 0.55;
      for (const part of [1, 0.68]) {
        ctx.globalAlpha = part === 1 ? 0.9 : 0.45;
        ctx.beginPath();
        ctx.arc(sim.x, sim.y, FEAR * part + Math.sin(now / 420) * 0.4, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Hollows: whirlpools that swallow a wisp.
      for (const ho of m.hollows) {
        glow(ctx, ho.x, ho.y, ho.r * 1.9, HUES.ruby.a, 0.6);
        ctx.fillStyle = HUES.ruby.b;
        ctx.beginPath();
        ctx.arc(ho.x, ho.y, ho.r, 0, TAU);
        ctx.fill();
        ctx.fillStyle = HUES.ruby.mid;
        ctx.beginPath();
        ctx.arc(ho.x, ho.y, ho.r * 0.62, 0, TAU);
        ctx.fill();
        ctx.save();
        ctx.translate(ho.x, ho.y);
        ctx.rotate(now / 620);
        ctx.strokeStyle = "#ffb0c0";
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 3; i++) {
          ctx.rotate(TAU / 3);
          ctx.beginPath();
          for (let j = 0; j <= 10; j++) {
            const r = ho.r * (0.98 - j * 0.085);
            ctx.lineTo(Math.cos(j * 0.27) * r, Math.sin(j * 0.27) * r);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // The ring they should go into: thick, mint, turning. It swells when one gets in.
      const pen = m.pen;
      const swell = 1 + ring * 0.07;
      glow(ctx, pen.x, pen.y, pen.r * 1.9, HUES.green.a, 0.6 + ring * 0.4);
      ctx.fillStyle = `rgba(47,210,145,${0.34 + ring * 0.3})`;
      ctx.beginPath();
      ctx.arc(pen.x, pen.y, pen.r, 0, TAU);
      ctx.fill();
      ctx.lineCap = "butt";
      const dash = (TAU * pen.r) / 14;
      for (const [dy, color, wide] of [
        [0.9, HUES.green.lo, 1.9],
        [0, "#7dffc8", 1.9],
        [-0.25, "#ffffff", 0.6],
      ] as const) {
        ctx.save();
        ctx.translate(pen.x, pen.y + dy);
        ctx.scale(swell, swell);
        ctx.rotate(-now / 2600);
        ctx.setLineDash([dash * 0.7, dash * 0.3]);
        ctx.strokeStyle = color;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.arc(0, 0, pen.r, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      for (const rk of m.rocks) rock(rk);

      for (const w of sim.wisps) {
        const hue = WISPS[w.id % WISPS.length]!;
        let tail = tails.get(w.id);
        if (!tail) tails.set(w.id, (tail = new Tail(420)));
        if (w.state === "lost") {
          // Down the drain, turning.
          const left = Math.max(0, 1 - w.st * 1.6);
          if (left > 0) stamp(ctx, `wisp${hue.a}scared`, w.x, w.y, WR * 1.25 * left, face(hue, "scared"), 1.2, (1 - left) * 9);
          continue;
        }
        const d = Math.hypot(w.x - sim.x, w.y - sim.y);
        const scared = w.state === "free" && d < FEAR ? 1 - d / FEAR : 0;
        const y = w.y + Math.sin(now / 260 + w.id * 1.7) * 0.5;
        tail.push(w.x, y, now);
        tail.draw(ctx, hue.a, WR * 1.15, 0.85);
        // At home its light is the ring's: pink light over the green would be grey.
        const home = w.state === "penned";
        glow(ctx, w.x, y, WR * (home ? 2.4 : 2.9 + scared * 0.9), home ? "#e2fff0" : hue.a, 0.9);
        const mood: Mood = home ? "home" : scared > 0.3 ? "scared" : "calm";
        // The face leans the way it is going.
        const lean = w.state === "free" ? Math.max(-0.35, Math.min(0.35, w.vx / 70)) : Math.sin(now / 300 + w.id) * 0.16;
        stamp(ctx, `wisp${hue.a}${mood}`, w.x + (scared > 0.3 ? Math.sin(now / 24 + w.id) * 0.16 : 0), y, WR * 1.28, face(hue, mood), 1.2, lean);
      }

      // You: a small sun.
      ctx.save();
      ctx.translate(sim.x, sim.y);
      ctx.rotate(now / 1500);
      ctx.lineCap = "round";
      for (const [color, wide] of [
        [HUES.gold.b, 1.3],
        ["#ffe27a", 0.8],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = wide;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const at = (i / 12) * TAU;
          const far = SR * (i % 2 ? 1.95 : 2.35);
          ctx.moveTo(Math.cos(at) * SR * 1.5, Math.sin(at) * SR * 1.5);
          ctx.lineTo(Math.cos(at) * far, Math.sin(at) * far);
        }
        ctx.stroke();
      }
      ctx.restore();
      orb(ctx, sim.x, sim.y, SR * 1.12, GOLD);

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
    if (!fieldRef.current) return;
    const p = toWorld(e, fieldRef.current, W, H);
    simRef.current?.point(p.x, p.y);
  };
  return (
    <div className={a.game} data-testid="herd">
      <GameHud
        round={round}
        rounds={ROUNDS}
        label="Meadow"
        prompt={over ? <span className={a.good}>All meadows done</span> : started ? `${count.in} of ${count.total} in the ring` : "Herd the wisps"}
        score={score}
        timer={active ? { key: `r${round}`, ms: ROUND_T * 1000 } : null}
      />
      <div
        className={`${a.room} ${s.room}`}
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
        <div ref={worldRef} className={`${k.stage} ${a.field} ${a.world} ${s.meadow}`}>
          <div ref={fieldRef} className={a.inner}>
            <Canopy wood={WOOD} tones={LEAVES} shade="#07457e" speck="#ffe07a" />
            <canvas ref={canvasRef} className={`${a.canvas} ${a.wide}`} data-testid="herd-field" aria-label="Herd. Move your lantern to drive the wisps into the glowing ring." />
          </div>
          {banner && (
            <div key={banner.k} className={a.banner}>
              <b>{banner.text}</b>
              <small>{banner.sub}</small>
            </div>
          )}
          {!started && !over && <span className={a.tapHint}>Drag your light behind them</span>}
        </div>
      </div>
      <p className={k.hint}>
        Wisps shy away from your light. Circle behind them and push them into the ring.<span className={k.keys}> On a keyboard: the arrow keys.</span>
      </p>
    </div>
  );
}
