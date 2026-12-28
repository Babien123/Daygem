"use client";

import { useEffect, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, gem, glow, orb, Particles, Shake, sunglow } from "@/games/kit/arcade";
import { hurtFlash, runLoop } from "@/games/kit/arcade-loop";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { CoilSim, type Dir, DV, G, STREAK_WINDOW } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Coil.module.css";
import { Jungle } from "./Jungle";

/** One square, in the 100 units the board is wide. */
const S = 100 / G;
const KEYS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
const GOLD = HUES.gold;
/** Plain gems never use gold, so a golden one always stands out. */
const PLAIN = [HUES.teal, HUES.pink, HUES.ice, HUES.green, HUES.ruby, HUES.blue];

/** The snake is gold at its head and runs through orange to pink at its tail: light, body and edge for each step on the way. */
const STOPS = [
  { top: [255, 232, 138], body: [255, 186, 40], edge: [160, 78, 6] },
  { top: [255, 190, 104], body: [255, 126, 44], edge: [152, 48, 12] },
  { top: [255, 158, 204], body: [238, 66, 142], edge: [122, 14, 72] },
] as const;
const SKIN = Array.from({ length: 41 }, (_, i) => {
  const at = (i / 40) * 2;
  const from = STOPS[Math.min(1, Math.floor(at))]!;
  const to = STOPS[Math.min(1, Math.floor(at)) + 1]!;
  const f = at - Math.min(1, Math.floor(at));
  const mix = (part: "top" | "body" | "edge") => `rgb(${from[part].map((v, n) => Math.round(v + (to[part][n]! - v) * f)).join(",")})`;
  return { top: mix("top"), body: mix("body"), edge: mix("edge") };
});

export function CoilGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<CoilSim | null>(null);
  const roundsRef = useRef<RoundOutcome[]>([]);
  const [score, setScore] = useState(0);
  const [eaten, setEaten] = useState(0);
  const [streak, setStreak] = useState(0);
  const [over, setOver] = useState(false);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const [started, setStarted] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  /** The snake waits for your first swipe or key. */
  const go = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new CoilSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters(0);
    const shake = new Shake();
    let pulse = 0;
    let dying = -1;
    /** Swallowed gems on their way down the body, as places in it. */
    let bulges: number[] = [];
    const stopFit = fitCanvas(canvas);

    const stopLoop = runLoop((dt, now) => {
      for (const e of go.current ? sim.step(dt) : []) {
        const cx = e.kind === "eat" || e.kind === "dead" ? e.at.x * S + S / 2 : 0;
        const cy = e.kind === "eat" || e.kind === "dead" ? e.at.y * S + S / 2 : 0;
        if (e.kind === "eat") {
          const hue = e.golden ? GOLD : PLAIN[(sim.eaten - 1) % PLAIN.length]!;
          fx.burst(cx, cy, e.golden ? 30 : 18, [hue.a, "#ffffff"], { speed: e.golden ? 66 : 46, shape: 1, size: 1.3 });
          fx.ring(cx, cy, e.golden ? 24 : 12, hue.a, e.golden ? 56 : 38, 0.9);
          floats.add(Math.max(8, Math.min(92, cx)), cy - 4, `+${e.points}`, e.golden ? "#ffd84d" : "#ffffff", e.golden ? 7.4 : 5.4);
          shake.add(e.golden ? 0.35 : 0.12);
          pulse = 1;
          bulges.push(0);
          roundsRef.current.push({ points: e.points, quality: Math.min(1, 0.4 + e.streak / 10) });
          sfx.correct(Math.min(6, e.streak - 1));
          setScore(sim.score);
          setEaten(sim.eaten);
          setStreak(e.streak);
          if (!e.golden && sim.eaten % 10 === 0) setBanner({ k: now, text: `${sim.eaten} gems`, sub: "Faster now" });
        } else if (e.kind === "golden") {
          sfx.sparkle();
          fx.ring(e.at.x * S + S / 2, e.at.y * S + S / 2, 18, GOLD.a, 34, 0.9);
        } else if (e.kind === "turn") {
          sfx.blip(0.2);
        } else if (e.kind === "dead") {
          shake.add(0.8);
          sfx.thud();
          fx.burst(cx, cy, 26, [HUES.ruby.a, "#ffffff", GOLD.a], { speed: 60, shape: 1, size: 1.3 });
          hurtFlash(fieldRef.current);
          dying = 0;
          setOver(true);
        }
      }
      if (sim.sinceEat > STREAK_WINDOW && sim.streak) setStreak(0);
      const head = sim.body[0]!;
      canvas.dataset.head = `${head.x},${head.y}`;
      canvas.dataset.gem = `${sim.gem.x},${sim.gem.y}`;
      canvas.dataset.dir = sim.dir;

      const sc = canvas.width / 100;
      const [ox, oy] = shake.offset(dt, 1.8);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sc, 0, 0, sc, ox * sc, oy * sc);

      const p = sim.over ? 0 : sim.progress;
      const nd = sim.queue[0] ?? sim.dir;
      const [dx, dy] = DV[nd];

      // The wall you are heading for lights up red when it is close.
      const gap = nd === "left" ? head.x : nd === "right" ? G - 1 - head.x : nd === "up" ? head.y : G - 1 - head.y;
      if (!sim.over && gap <= 2) {
        const wx = dx ? (dx > 0 ? 100 : 0) : head.x * S + S / 2;
        const wy = dy ? (dy > 0 ? 100 : 0) : head.y * S + S / 2;
        glow(ctx, wx, wy, 20, HUES.ruby.a, 0.95 - gap * 0.25);
      }

      // The gems lie on their own light.
      const beat = 1 + Math.sin(now / 180) * 0.07;
      const gx = sim.gem.x * S + S / 2;
      const gy = sim.gem.y * S + S / 2;
      const hue = PLAIN[sim.eaten % PLAIN.length]!;
      glow(ctx, gx, gy, S * 2.2, hue.a, 0.85);
      gem(ctx, gx, gy + Math.sin(now / 320) * 0.4, S * 0.72 * beat, hue, Math.sin(now / 400) * 0.16);
      const g = sim.golden;
      if (g && (g.ttl >= 2 || Math.floor(now / 120) % 2)) {
        const x = g.x * S + S / 2;
        const y = g.y * S + S / 2;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(now / 1400);
        ctx.fillStyle = "rgba(255,142,104,0.62)";
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-1.3, -S * 2);
          ctx.lineTo(1.3, -S * 2);
          ctx.fill();
        }
        ctx.restore();
        sunglow(ctx, x, y, S * 2.4, "#ffc845", 0.9);
        gem(ctx, x, y, S * 0.8 * beat, GOLD);
        // How long it stays.
        ctx.lineCap = "round";
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = HUES.violet.lo;
        ctx.beginPath();
        ctx.arc(x, y, S * 1.12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#ffe27a";
        ctx.beginPath();
        ctx.arc(x, y, S * 1.12, -Math.PI / 2, -Math.PI / 2 + (g.ttl / 6) * Math.PI * 2);
        ctx.stroke();
      }

      // The body lies through the middle of its squares, so every bend stays a clean corner; only the two ends slide.
      const mid = (c: { x: number; y: number }) => ({ x: c.x * S + S / 2, y: c.y * S + S / 2 });
      const tail = sim.body.at(-1)!;
      const ahead = sim.body.at(-2) ?? { x: tail.x + dx, y: tail.y + dy };
      const pts = [
        { x: (head.x + dx * p) * S + S / 2, y: (head.y + dy * p) * S + S / 2 },
        ...sim.body.slice(0, -1).map(mid),
        { x: (tail.x + (ahead.x - tail.x) * p) * S + S / 2, y: (tail.y + (ahead.y - tail.y) * p) * S + S / 2 },
      ];
      if (dying >= 0) dying += dt * 34;
      const n = pts.length;
      bulges = bulges.map((b) => b + dt * 24).filter((b) => b < n + 2);
      const wide = (i: number) => {
        let w = S * (0.92 - (i / Math.max(1, n - 1)) * 0.36);
        for (const b of bulges) w *= 1 + 0.42 * Math.exp(-(((i - b) / 1.2) ** 2));
        return w;
      };
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      // Laid on in coats, each over the whole length: shade on the floor, dark edge, body, and the light along its upper side.
      const coat = (part: "top" | "body" | "edge" | "shade", width: number, lift: number) => {
        for (let i = n - 1; i >= 1; i--) {
          if (dying >= 0 && i < dying) continue;
          const w = wide(i);
          ctx.strokeStyle = part === "shade" ? "rgba(44,14,122,0.42)" : SKIN[Math.round((i / Math.max(1, n - 1)) * 40)]![part];
          ctx.lineWidth = w * width;
          ctx.beginPath();
          ctx.moveTo(pts[i]!.x + w * lift, pts[i]!.y + w * lift);
          ctx.lineTo(pts[i - 1]!.x + w * lift, pts[i - 1]!.y + w * lift);
          ctx.stroke();
        }
      };
      coat("shade", 1.04, 0.24);
      coat("edge", 1, 0);
      coat("body", 0.78, -0.03);
      coat("top", 0.24, -0.17);
      if (dying >= 0 && dying < n) {
        const at = pts[Math.min(n - 1, Math.floor(dying))]!;
        fx.burst(at.x, at.y, 4, [GOLD.a, HUES.orange.a, HUES.pink.a], { speed: 34, size: 1 });
      }
      // The head: a ball of light that looks where it is going.
      if (dying < 0) {
        const h = pts[0]!;
        const size = S * 0.66 * (1 + pulse * 0.2);
        sunglow(ctx, h.x, h.y, S * (1.9 + Math.min(5, sim.streak) * 0.16), "#ffc845", 0.95);
        orb(ctx, h.x, h.y, size, GOLD);
        for (const side of [-1, 1]) {
          const ex = h.x + dx * size * 0.36 - dy * side * size * 0.46;
          const ey = h.y + dy * size * 0.36 + dx * side * size * 0.46;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex, ey, size * 0.31, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#3c1488";
          ctx.beginPath();
          ctx.arc(ex + dx * size * 0.11, ey + dy * size * 0.11, size * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
        if (go.current && sim.streak >= 3 && Math.random() < dt * 26) fx.burst(h.x, h.y, 1, ["#ffe27a", "#ffffff"], { speed: 12, size: 0.7, decay: 1.8 });
      }
      pulse = Math.max(0, pulse - dt * 4);
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0 || dying < n;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [seed]);

  const turn = (d: Dir) => {
    simRef.current?.turn(d);
    go.current = true;
    setStarted(true);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEYS[e.key];
      if (!d) return;
      e.preventDefault();
      turn(d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = roundsRef.current;
      onFinish({ score: simRef.current?.score ?? 0, rounds: all.length ? all : [{ points: 0, quality: 0 }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1700);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={a.game}>
      <GameHud round={eaten} label="Gems" prompt={over ? <span className={a.bad}>Crashed</span> : streak >= 2 ? <span className={a.good}>Streak ×{streak}</span> : "Swipe to steer"} score={score} />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const st = swipe.current;
          if (!st) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
          turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => (swipe.current = null)}
        onPointerCancel={() => (swipe.current = null)}
      >
        <div ref={fieldRef} className={`${k.stage} ${a.field} ${a.world} ${s.wild}`}>
          <Jungle />
          <div className={`${a.inner} ${s.board}`}>
            <canvas ref={canvasRef} className={a.canvas} data-testid="coil-field" aria-label="Coil board. Swipe or use the arrow keys to steer." />
            <span className={s.heat} data-on={(streak >= 5 && !over) || undefined} aria-hidden />
          </div>
          {banner && !over && (
            <div key={banner.k} className={a.banner}>
              <b>{banner.text}</b>
              <small>{banner.sub}</small>
            </div>
          )}
          {!started && !over && <span className={a.tapHint}>Swipe<span className={k.keys}> or use the arrow keys</span> to start</span>}
        </div>
      </div>
      <p className={`${k.hint} ${s.hint}`}>Quick gems build a streak. Golden gems vanish after six seconds.</p>
    </div>
  );
}
