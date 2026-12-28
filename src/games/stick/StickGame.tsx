"use client";

import { useEffect, useRef, useState } from "react";
import { HUES, type Hue } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, gem, glow, orb, Particles, Shake, wideView } from "@/games/kit/arcade";
import { hurtFlash, runLoop } from "@/games/kit/arcade-loop";
import { bunch, flanks, Spires } from "@/games/kit/Spires";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { CX, CY, ENTRY, FLIGHT, H, LIVES, PIN_LEN, R, StickSim, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Stick.module.css";

const TAU = Math.PI * 2;
/** No greens: those are the gems on the rim. No ice: that is the room. The boss is gold. */
const WHEELS: readonly Hue[] = [HUES.ruby, HUES.violet, HUES.ember, HUES.indigo, HUES.pink, HUES.orchid];
/** Where the tip of the next pin waits. */
const READY_Y = 116;
/** How deep a pin goes in. */
const DEPTH = 3;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** From a facet in the shade to one that glints, in 24 steps. */
const ramps = new Map<Hue, string[]>();
function ramp(hue: Hue): string[] {
  const known = ramps.get(hue);
  if (known) return known;
  const stops = [rgb(hue.mid), rgb(hue.b), rgb(hue.a), hue.tint.split(",").map(Number), [255, 255, 255]];
  const made = Array.from({ length: 24 }, (_, i) => {
    const at = (i / 23) * (stops.length - 1);
    const n = Math.min(stops.length - 2, Math.floor(at));
    return `rgb(${stops[n]!.map((v, c) => Math.round(v + (stops[n + 1]![c]! - v) * (at - n))).join(",")})`;
  });
  ramps.set(hue, made);
  return made;
}

/** The facets of the wheel: a rim of long triangles and, between them, a ring round the flat face. Corners as [angle, radius]. */
type Facet = readonly (readonly [number, number])[];
const FACE = 0.56;
const facets = (sides: number): Facet[] =>
  Array.from({ length: sides }, (_, i) => {
    const step = TAU / sides;
    const at = i * step;
    return [
      [[at, R], [at + step, R], [at + step / 2, R * FACE]],
      [[at + step / 2, R * FACE], [at + step, R], [at + step * 1.5, R * FACE]],
    ] as const;
  }).flat();
/** Ice standing in the corners of the hall. On a computer it goes on to both sides, higher and higher. */
const ICE_FAR = [...bunch(3, 31, 5, 0.06), ...bunch(97, 36, 5.4, -0.06), ...flanks(19, 22, 28, (out) => 26 + out * 0.46)];
const ICE_NEAR = [...bunch(-1, 18, 4.6, 0.05), ...bunch(15, 8, 3.2), ...bunch(86, 9, 3.4), ...bunch(102, 21, 5, -0.05), ...flanks(5, 36, 32, (out) => 10 + out * 0.28)];
const ROUND = facets(10);
const BOSS = facets(8);

/** A needle of ice with a glass head, along +x with its point at 0, 0. */
function pin(ctx: CanvasRenderingContext2D, head: Hue, size = 1) {
  const long = (PIN_LEN - 2) * size;
  const wide = 0.95 * size;
  ctx.fillStyle = "#0a5ca6";
  ctx.beginPath();
  ctx.moveTo(-0.5 * size, 0);
  ctx.lineTo(3 * size, -wide - 0.35 * size);
  ctx.lineTo(long, -wide - 0.35 * size);
  ctx.lineTo(long, wide + 0.35 * size);
  ctx.lineTo(3 * size, wide + 0.35 * size);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(3 * size, -wide);
  ctx.lineTo(long, -wide);
  ctx.lineTo(long, 0);
  ctx.fill();
  ctx.fillStyle = "#a8dcff";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(long, 0);
  ctx.lineTo(long, wide);
  ctx.lineTo(3 * size, wide);
  ctx.fill();
  orb(ctx, long + 1 * size, 0, 2.15 * size, head);
}

interface Loose {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  head: Hue;
}
interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  shape: [number, number][];
  color: string;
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
    const pieces: Piece[] = [];
    let rings: { r: number; at: number; color: string }[] = [];
    let jolt = 0;
    let shown = 1;
    let entered = performance.now();
    let scowl = 0;
    const stopFit = fitCanvas(canvas);
    const wheel = () => (sim.stage.boss ? HUES.gold : WHEELS[(sim.stage.n - 1) % WHEELS.length]!);
    /** Pins that sat in the wheel from the start have heads of their own colour. */
    const headOf = (local: number) => (sim.stage.blockers.includes(local) ? HUES.pink : HUES.gold);
    const onRim = (local: number, r: number) => ({ x: CX + Math.cos(local + sim.angle) * r, y: CY + Math.sin(local + sim.angle) * r });

    const stopLoop = runLoop((dt, now) => {
      const wasStuck = [...sim.stuck];
      const wasAngle = sim.angle;
      const hueWas = wheel();
      for (const e of sim.step(dt)) {
        if (e.kind === "stick") {
          jolt = 1;
          rings.push({ r: R + 1, at: now, color: "#ffffff" });
          sfx.place();
          shake.add(0.12);
          const p = onRim(e.angle, R);
          fx.burst(p.x, p.y, 10, ["#ffffff", hueWas.a, `rgb(${hueWas.tint})`], { speed: 38, shape: 1, size: 1.1, gravity: 40 });
          floats.add(CX + 15, CY + R + 11, "+10", "#ffffff", 7);
        } else if (e.kind === "gem") {
          const p = onRim(e.angle, R + 2.5);
          fx.burst(p.x, p.y, 24, [HUES.lime.a, "#ffffff", "#e9ff9a"], { speed: 60, shape: 1, size: 1.4 });
          fx.ring(p.x, p.y, 18, "#e9ff9a", 46, 1);
          floats.add(CX - 17, CY + R + 11, "+25", "#ffd84d", 8.4);
          sfx.sparkle();
        } else if (e.kind === "clash") {
          loose.push({ x: CX, y: CY + R + 2, vx: (Math.random() - 0.5) * 50, vy: 70, turn: ENTRY, spin: (Math.random() < 0.5 ? -1 : 1) * 14, head: HUES.gold });
          fx.burst(CX, CY + R + 6, 22, ["#ff6a88", "#ffffff"], { speed: 62, shape: 1, size: 1.3 });
          rings.push({ r: 6, at: now, color: "#ff8fa6" });
          shake.add(0.8);
          sfx.wrong();
          hurtFlash(fieldRef.current);
          setLives(sim.lives);
        } else if (e.kind === "clear") {
          // The wheel bursts into its facets, and the pins fly out.
          const tones = ramp(hueWas);
          for (const f of sim.stage.boss ? BOSS : ROUND) {
            const pts = f.map(([at, r]) => [Math.cos(at + wasAngle) * r, Math.sin(at + wasAngle) * r] as [number, number]);
            const mx = pts.reduce((n, p) => n + p[0], 0) / pts.length;
            const my = pts.reduce((n, p) => n + p[1], 0) / pts.length;
            const fast = 3 + Math.random() * 3.4;
            pieces.push({ x: CX + mx, y: CY + my, vx: mx * fast, vy: my * fast - 34, turn: 0, spin: (Math.random() - 0.5) * 12, shape: pts.map((p) => [p[0] - mx, p[1] - my]), color: tones[6 + Math.floor(Math.random() * 14)]! });
          }
          fx.burst(CX, CY, 40, [hueWas.a, "#ffffff", `rgb(${hueWas.tint})`], { speed: 92, shape: 1, gravity: 60, size: 1.8 });
          rings.push({ r: 8, at: now, color: "#ffffff" }, { r: 2, at: now, color: `rgb(${hueWas.tint})` });
          for (const local of wasStuck.concat([ENTRY - wasAngle])) {
            const at = local + wasAngle;
            loose.push({ x: CX + Math.cos(at) * R, y: CY + Math.sin(at) * R, vx: Math.cos(at) * 60, vy: Math.sin(at) * 60 - 20, turn: at, spin: (Math.random() - 0.5) * 16, head: headOf(local) });
          }
          shake.add(0.7);
          sfx.solved();
          setBanner({ k: now, text: sim.stage.boss ? "Boss down!" : `Wheel ${e.stage} shattered`, sub: `+${e.bonus}` });
        } else if (e.kind === "over") {
          setOver(true);
        }
      }
      if (sim.stage.n !== shown) {
        shown = sim.stage.n;
        entered = now;
        setStage(shown);
        if (sim.stage.boss) setBanner({ k: now, text: "Boss wheel", sub: "It spins how it likes" });
      }
      setScore(sim.score);
      canvas.dataset.safe = sim.safeNow() ? "1" : "0";
      canvas.dataset.left = String(sim.left);
      canvas.dataset.stage = String(sim.stage.n);

      const { scale, side: beside } = wideView(canvas, W, H);
      const [jx, jy] = shake.offset(dt, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (beside + jx) * scale, jy * scale);
      const hue = wheel();

      // Light turning slowly behind the wheel, and arcs running round it.
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(now / 9000);
      ctx.fillStyle = "rgba(214,244,255,0.13)";
      ctx.beginPath();
      const far = Math.hypot(CX + beside, H) * 1.05;
      for (let i = 0; i < 9; i++) {
        const at = (i / 9) * TAU;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(at) * far, Math.sin(at) * far);
        ctx.lineTo(Math.cos(at + 0.26) * far, Math.sin(at + 0.26) * far);
      }
      ctx.fill();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(226,248,255,0.65)";
      for (const [r, pace, from, to] of [
        [36, 0.42, 0, 1.5],
        [36, 0.42, 3.3, 4.2],
        [40.5, -0.3, 1, 2.8],
        [40.5, -0.3, 4.4, 5],
      ] as const) {
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, r, from + (now / 1000) * pace - now / 9000, to + (now / 1000) * pace - now / 9000);
        ctx.stroke();
      }
      ctx.restore();
      rings = rings.filter((q) => now - q.at < 520);
      for (const q of rings) {
        const run = (now - q.at) / 520;
        ctx.globalAlpha = 1 - run;
        ctx.strokeStyle = q.color;
        ctx.lineWidth = 2 * (1 - run) + 0.2;
        ctx.beginPath();
        ctx.arc(CX, CY, q.r + run * 34, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!sim.clearing) {
        jolt = Math.max(0, jolt - dt * 6);
        // A new wheel springs in.
        const t = Math.min(1, (now - entered) / 460);
        const size = (1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2) * (1 + jolt * 0.05);
        const cy = CY - jolt * 1.1;
        glow(ctx, CX, cy, 46 * size, "#d2f3ff", 0.75);
        glow(ctx, CX, cy, 27 * size, hue.a, 0.95);
        ctx.save();
        ctx.translate(CX, cy);
        ctx.scale(size, size);
        for (const p of sim.stuck) {
          ctx.save();
          ctx.rotate(p + sim.angle);
          ctx.translate(R - DEPTH, 0);
          pin(ctx, headOf(p));
          ctx.restore();
        }
        // Every facet takes its light from where it points right now, so the wheel glitters as it turns.
        const tones = ramp(hue);
        const boss = sim.stage.boss;
        const sides = boss ? 8 : 10;
        const rim = (r: number, turn = 0) => {
          ctx.beginPath();
          for (let i = 0; i < sides; i++) {
            const at = (i / sides) * TAU + sim.angle + turn;
            ctx.lineTo(Math.cos(at) * r, Math.sin(at) * r);
          }
          ctx.closePath();
        };
        ctx.lineJoin = "round";
        ctx.strokeStyle = hue.lo;
        ctx.lineWidth = 1.7;
        rim(R);
        ctx.stroke();
        for (const f of boss ? BOSS : ROUND) {
          const mid = f.reduce((n, c) => n + c[0], 0) / 3 + sim.angle;
          const inner = f[0]![1] < R;
          const light = 0.5 + 0.5 * Math.cos(mid + 2.2);
          const tone = (inner ? 0.24 + light * 0.5 : 0.08 + light ** 1.6 * 0.86) + jolt * 0.14;
          ctx.fillStyle = tones[Math.max(0, Math.min(23, Math.round(tone * 23)))]!;
          ctx.beginPath();
          for (const [at, r] of f) ctx.lineTo(Math.cos(at + sim.angle) * r, Math.sin(at + sim.angle) * r);
          ctx.fill();
        }
        const face = ctx.createLinearGradient(-R * 0.4, -R * 0.5, R * 0.4, R * 0.5);
        face.addColorStop(0, `rgb(${hue.tint})`);
        face.addColorStop(0.42, hue.a);
        face.addColorStop(1, hue.b);
        ctx.fillStyle = face;
        rim(R * FACE, Math.PI / sides);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = 0.5;
        ctx.stroke();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.moveTo(-R, -1);
        ctx.lineTo(0.5, -R);
        ctx.lineTo(4, -R);
        ctx.lineTo(-R, 4.4);
        ctx.fill();
        ctx.restore();
        if (boss) {
          // It has a temper.
          scowl += ((jolt > 0.05 ? 1 : 0) - scowl) * Math.min(1, dt * 16);
          for (const side of [-1, 1]) {
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(side * 3.4, -0.4, 2.2, 2.5 - scowl * 1.7, 0, 0, TAU);
            ctx.fill();
            ctx.fillStyle = "#5a1a8c";
            ctx.beginPath();
            ctx.ellipse(side * 3.4, 0.5, 1.05, Math.min(1.25, 2.3 - scowl * 1.7), 0, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = "#a8480a";
            ctx.lineWidth = 1.1;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(side * 5.8, -4.3);
            ctx.lineTo(side * 1.5, -2.5 + scowl * 0.5);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(0, 6.6, 2.4, Math.PI * 1.16, Math.PI * 1.84);
          ctx.stroke();
        }
        for (const g of sim.gems) {
          const at = g + sim.angle;
          const x = Math.cos(at) * (R + 2.9);
          const y = Math.sin(at) * (R + 2.9);
          glow(ctx, x, y, 7.4 + Math.sin(now / 160) * 0.8, "#e4ff8a", 0.95);
          gem(ctx, x, y, 3.1, HUES.lime, at - Math.PI / 2);
        }
        ctx.restore();
      }

      // Pins in the air, light behind them.
      const waiting = sim.left - sim.flying.length;
      for (const f of sim.flying) {
        const run = Math.min(1, f.t / FLIGHT);
        const y = READY_Y - (READY_Y - (CY + R - DEPTH)) * run;
        const l = ctx.createLinearGradient(0, y + PIN_LEN, 0, y + PIN_LEN + 34);
        l.addColorStop(0, "rgba(255,236,160,0.95)");
        l.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = l;
        ctx.beginPath();
        ctx.moveTo(CX - 1.9, y + PIN_LEN);
        ctx.lineTo(CX, y + PIN_LEN + 34);
        ctx.lineTo(CX + 1.9, y + PIN_LEN);
        ctx.fill();
        ctx.save();
        ctx.translate(CX, y);
        ctx.rotate(ENTRY);
        pin(ctx, HUES.gold);
        ctx.restore();
      }
      if (waiting > 0 && !sim.over && !sim.clearing) {
        // The next one, breathing, with a dotted line to where it will go in.
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        for (let i = 0; i < 9; i++) {
          const y = READY_Y - 4 - i * 4 - ((now / 60) % 4);
          ctx.globalAlpha = 1 - i / 9;
          ctx.beginPath();
          ctx.arc(CX, y, 0.55, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        const y = READY_Y + (sim.flying.length ? 3 : Math.sin(now / 260) * 0.7);
        glow(ctx, CX, y + 7, 12, "#ffffff", 0.7);
        ctx.save();
        ctx.translate(CX, y);
        ctx.rotate(ENTRY);
        pin(ctx, HUES.gold);
        ctx.restore();
      }
      // The rest stand in a row along the bottom.
      for (let i = 0; i < waiting - 1; i++) {
        ctx.save();
        ctx.translate(CX + (i - (waiting - 2) / 2) * 5.6, H - 7.4);
        ctx.rotate(ENTRY);
        pin(ctx, HUES.gold, 0.46);
        ctx.restore();
      }

      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i]!;
        p.vy += 170 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        if (p.y > H + 14) {
          pieces.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.turn);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 0.35;
        ctx.beginPath();
        for (const [x, y] of p.shape) ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      for (let i = loose.length - 1; i >= 0; i--) {
        const l = loose[i]!;
        l.vy += 160 * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.turn += l.spin * dt;
        if (l.y > H + 16) {
          loose.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.turn);
        pin(ctx, l.head);
        ctx.restore();
      }
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0 || loose.length > 0;
    });
    return () => {
      stopLoop();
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
      <GameHud round={stage} label="Wheel" prompt={over ? <span className={a.bad}>Out of lives</span> : boss ? <span className={a.good}>Boss wheel</span> : "Tap to throw"} score={score} lives={{ left: lives, total: LIVES }} />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          throwPin();
        }}
      >
        <div ref={fieldRef} className={`${k.stage} ${a.field} ${a.world} ${s.hall}`}>
          <div className={a.inner}>
            <Spires row={ICE_FAR} tones={["#0a69b8", "#1c86d2", "#5cbcf4"]} />
            <Spires row={ICE_NEAR} tones={["#1680cc", "#45b0ee", "#c2f0ff"]} />
            <canvas ref={canvasRef} className={`${a.canvas} ${a.wide}`} data-testid="stick-field" aria-label="Stick. Tap to throw a pin into the spinning wheel." />
          </div>
          {banner && (
            <div key={banner.k} className={`${a.banner} ${s.low}`}>
              <b>{banner.text}</b>
              <small>{banner.sub}</small>
            </div>
          )}
          {!started && !over && <span className={`${a.tapHint} ${s.tip}`}>Tap anywhere</span>}
        </div>
      </div>
      <p className={k.hint}>
        Wait for a clear gap. Spear the green gems on the rim for extra.<span className={k.keys}> Space throws too.</span>
      </p>
    </div>
  );
}
