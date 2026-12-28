"use client";

import { useEffect, useRef, useState } from "react";
import { HUES, type Hue } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, glow, orb, Particles, Shake, slab, stamp, sunglow } from "@/games/kit/arcade";
import { hurtFlash, runLoop, toWorld } from "@/games/kit/arcade-loop";
import k from "@/games/kit/Stage.module.css";
import { Tail } from "@/games/kit/tail";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Ball, BALL_R, type Brick, BRICK_H, BRICK_W, H, LIVES, PADDLE_H, PADDLE_Y, type PowerKind, RicochetSim, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Ricochet.module.css";

const TAU = Math.PI * 2;
const { gold: GOLD, violet: VIOLET, teal: TEAL } = HUES;
const BRICKS: readonly Hue[] = [VIOLET, HUES.green, HUES.pink, GOLD, HUES.ice, HUES.orange];
/** Unbreakable: steel, cold beside the gems. */
const STEEL: Hue = { hi: "", mid: "", lo: "#2b468f", tint: "226, 236, 255", a: "#a9c1fa", b: "#6487d6" };
/** The light behind the wall changes from level to level. */
const SKIES = [HUES.blue, VIOLET, TEAL, HUES.indigo, HUES.orchid, HUES.ice];

const POWERS: Record<PowerKind, { hue: Hue; text: string }> = {
  multi: { hue: HUES.ice, text: "Multiball!" },
  wide: { hue: HUES.green, text: "Wide paddle" },
  slow: { hue: GOLD, text: "Slow ball" },
  life: { hue: HUES.pink, text: "+1 ball" },
};

/** Drawn in units of half a brick's width, round its middle. */
const BH = BRICK_H / BRICK_W;
type Look = "gem" | "power" | "tough" | "cracked" | "stone";
const brickArt = (hue: Hue, look: Look) => (g: CanvasRenderingContext2D) => {
  const x = -1;
  const y = -BH;
  const bar = (inset: number, r: number) => {
    g.beginPath();
    g.roundRect(x + inset, y + inset, 2 - inset * 2, BH * 2 - inset * 2, r);
  };
  g.fillStyle = hue.lo;
  g.beginPath();
  g.roundRect(x, y + 0.1, 2, BH * 2, 0.16);
  g.fill();
  // A long cut stone: lit slope on top, dark one below, and a flat face.
  g.save();
  bar(0, 0.16);
  g.fillStyle = hue.a;
  g.fill();
  g.clip();
  const slope = (color: string, ...p: number[]) => {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
    g.fill();
  };
  const ix = 0.78;
  const iy = BH - 0.17;
  slope(`rgb(${hue.tint})`, -1, -BH, 1, -BH, ix, -iy, -ix, -iy);
  slope(hue.b, -1, BH, 1, BH, ix, iy, -ix, iy);
  slope(`rgba(${hue.tint},0.45)`, -1, -BH, -ix, -iy, -ix, iy, -1, BH);
  const face = g.createLinearGradient(0, -iy, 0, iy);
  face.addColorStop(0, hue.a);
  face.addColorStop(1, hue.b);
  g.fillStyle = face;
  g.fillRect(-ix, -iy, ix * 2, iy * 2);
  if (look !== "stone") {
    g.globalAlpha = 0.5;
    slope("#ffffff", -0.62, -iy, -0.36, -iy, -0.54, iy, -0.8, iy);
    slope("#ffffff", -0.28, -iy, -0.2, -iy, -0.38, iy, -0.46, iy);
    g.globalAlpha = 1;
  }
  g.restore();
  if (look === "tough") {
    // Cased: one hit takes the casing off.
    g.strokeStyle = "#f4f7ff";
    g.lineWidth = 0.13;
    bar(0.065, 0.12);
    g.stroke();
    g.fillStyle = "#f4f7ff";
    for (const side of [-1, 1]) g.fillRect(side * 0.42 - 0.065, -BH, 0.13, BH * 2);
  }
  if (look === "cracked") {
    g.strokeStyle = "#ffffff";
    g.lineWidth = 0.07;
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(-0.3, -BH);
    g.lineTo(0, -0.08);
    g.lineTo(-0.16, 0.16);
    g.lineTo(-0.02, BH);
    g.moveTo(0, -0.08);
    g.lineTo(0.34, 0.06);
    g.lineTo(0.5, -0.18);
    g.moveTo(0.34, 0.06);
    g.lineTo(0.46, BH);
    g.stroke();
  }
  if (look === "stone") {
    for (const side of [-1, 1]) {
      g.fillStyle = STEEL.lo;
      g.beginPath();
      g.arc(side * 0.6, 0.02, 0.12, 0, TAU);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(side * 0.6 - 0.02, -0.02, 0.07, 0, TAU);
      g.fill();
    }
  }
  if (look === "power") {
    // A star: something falls out of this one.
    g.fillStyle = "#ffffff";
    g.strokeStyle = hue.lo;
    g.lineWidth = 0.1;
    g.lineJoin = "round";
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const at = (i / 10) * TAU - Math.PI / 2;
      const r = i % 2 ? 0.16 : 0.36;
      g.lineTo(0.12 + Math.cos(at) * r, 0.02 + Math.sin(at) * r);
    }
    g.closePath();
    g.stroke();
    g.fill();
  }
};

const capsule = (kind: PowerKind) => (g: CanvasRenderingContext2D) => {
  const { hue } = POWERS[kind];
  slab(g, -1, -0.62, 2, 1.36, 0.62, hue, 0.16);
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.beginPath();
  g.roundRect(-0.62, -0.5, 1.1, 0.13, 0.06);
  g.fill();
  g.strokeStyle = g.fillStyle = "#ffffff";
  g.lineWidth = 0.13;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  if (kind === "multi") {
    for (const [x, y] of [[-0.36, 0.12], [0, -0.12], [0.36, 0.12]] as const) {
      g.moveTo(x + 0.17, y);
      g.arc(x, y, 0.17, 0, TAU);
    }
    g.fill();
  } else if (kind === "wide") {
    g.moveTo(-0.56, 0);
    g.lineTo(0.56, 0);
    for (const side of [-1, 1]) {
      g.moveTo(side * 0.34, -0.22);
      g.lineTo(side * 0.56, 0);
      g.lineTo(side * 0.34, 0.22);
    }
    g.stroke();
  } else if (kind === "slow") {
    g.arc(0, 0, 0.33, 0, TAU);
    g.moveTo(0, -0.18);
    g.lineTo(0, 0);
    g.lineTo(0.14, 0.08);
    g.stroke();
  } else {
    g.moveTo(0, 0.34);
    g.bezierCurveTo(-0.56, -0.02, -0.4, -0.4, -0.14, -0.34);
    g.quadraticCurveTo(-0.03, -0.3, 0, -0.18);
    g.quadraticCurveTo(0.03, -0.3, 0.14, -0.34);
    g.bezierCurveTo(0.4, -0.4, 0.56, -0.02, 0, 0.34);
    g.fill();
  }
};

/**
 * Glass pipes on both sides of the hall, on a computer, like an organ: taller the further out, and in front of them some with
 * gem-coloured light in them. The same ones every time.
 */
const PIPES = (() => {
  const luck = (n: number) => {
    const v = Math.sin(n * 91.7) * 43758.5453;
    return v - Math.floor(v);
  };
  /** A pipe with a round top, from y down to the floor. */
  const pipe = (x: number, y: number, w: number) => `M${x.toFixed(1)} ${H + 2}V${(y + w / 2).toFixed(1)}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${H + 2}z`;
  const row = (from: number, step: number, w: number, tall: (out: number, n: number) => number) =>
    [0, 1].flatMap((side) =>
      Array.from({ length: Math.floor((180 - from) / step) }, (_, i) => {
        const out = from + i * step;
        return { x: side ? W + out : -out - w, w, y: H - tall(out, side * 50 + i), n: i + side * 3 };
      }),
    );
  const far = row(15, 9.4, 7, (out, n) => 40 + out * 0.5 + luck(n) * 16);
  const near = row(11, 14.6, 10, (out, n) => 20 + out * 0.42 + luck(n + 9) * 12);
  const light = [HUES.pink, HUES.gold, HUES.green, HUES.violet, HUES.orange, HUES.ice];
  return {
    far: far.map((p) => pipe(p.x, p.y, p.w)).join(""),
    farShine: far.map((p) => `M${(p.x + 1.9).toFixed(1)} ${(p.y + 4).toFixed(1)}V${H}`).join(""),
    near: near.map((p) => pipe(p.x, p.y, p.w)).join(""),
    nearShine: near.map((p) => `M${(p.x + 2.6).toFixed(1)} ${(p.y + 5).toFixed(1)}V${H}`).join(""),
    lit: near.map((p) => {
      const top = p.y + (H - p.y) * (0.3 + luck(p.x) * 0.3);
      return { x: p.x + 1.1, w: p.w - 2.2, y: top, free: Math.round(top - p.y - 2), hue: light[p.n % light.length]! };
    }),
  };
})();

export function RicochetGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<RicochetSim | null>(null);
  const roundsRef = useRef<RoundOutcome[]>([]);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(LIVES);
  const [combo, setCombo] = useState(0);
  const [banner, setBanner] = useState<{ n: number; text: string; sub?: string } | null>(null);
  /** The whole hall, the part of it the ball flies in, and the pipes on both sides. */
  const worldRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const pipesRef = useRef<SVGSVGElement>(null);
  const [over, setOver] = useState(false);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new RicochetSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters(0);
    const shake = new Shake();
    const tails = new Map<Ball, Tail>();
    /** Rings where the ball met the edge, bricks that shake after a hit, and the flash a broken one leaves. */
    let pings: { x: number; y: number; at: number }[] = [];
    let flashes: { x: number; y: number; at: number }[] = [];
    const shaken = new Map<Brick, number>();
    let wallOf = 0;
    let builtAt = 0;
    let squash = 0;
    let wide = sim.paddleW;
    let levelScore = 0;
    const stopFit = fitCanvas(canvas);
    setBanner({ n: performance.now(), text: "Level 1" });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /** The light in the pipes hops when you hit a brick of its color, or all of it in a wave. Only a wide screen has room for them. */
    const hop = (color: string | null, high: number) => {
      const pipes = pipesRef.current;
      if (!pipes || calm || worldRef.current!.clientWidth < fieldRef.current!.clientWidth * 1.25) return;
      pipes.querySelectorAll<SVGGElement>(color ? `[data-hue="${color}"]` : "[data-hue]").forEach((el, i) => {
        const up = Math.min(high, Number(el.dataset.free));
        el.animate([{ transform: "none", easing: "cubic-bezier(0.2, 0.9, 0.4, 1)" }, { transform: `translateY(${-up}px)`, offset: 0.28, easing: "cubic-bezier(0.5, 0, 0.4, 1)" }, { transform: `translateY(${up * 0.18}px)`, offset: 0.72 }, { transform: "none" }], { duration: 640, delay: color ? 0 : i * 34 });
      });
    };

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "brick") {
          const b = e.brick;
          const hue = BRICKS[b.color]!;
          const cx = b.x + BRICK_W / 2;
          const cy = b.y + BRICK_H / 2;
          if (e.broke) {
            fx.burst(cx, cy, 16, [hue.a, "#ffffff", `rgb(${hue.tint})`], { speed: 60, size: 1.5, gravity: 90, shape: 1, decay: 1.3 });
            flashes.push({ x: cx, y: cy, at: now });
            const hot = e.combo >= 6;
            floats.add(Math.max(9, Math.min(W - 9, cx)), cy, `+${e.points}`, hot ? "#ffd84d" : "#ffffff", hot ? 7.6 : 6);
            shake.add(0.12 + Math.min(0.2, e.combo * 0.02));
            sfx.correct(Math.min(6, Math.floor(e.combo / 2)));
            levelScore += e.points;
            setCombo(e.combo);
            hop(hue.a, 9 + Math.min(12, e.combo * 2));
          } else {
            shaken.set(b, now);
            fx.burst(cx, cy, 9, "#f4f7ff", { speed: 40, size: 1, gravity: 80, shape: 2 });
            sfx.hit(0);
            hop(hue.a, 4);
          }
          setScore(sim.score);
        } else if (e.kind === "paddle") {
          squash = 1;
          sfx.place();
          fx.burst(e.x, PADDLE_Y, 8, ["#ffffff", "#d9c8ff"], { speed: 28, size: 0.8, up: 14 });
          setCombo(0);
        } else if (e.kind === "wall") {
          pings.push({ x: e.x, y: e.y, at: now });
        } else if (e.kind === "stone") {
          sfx.thud();
          fx.burst(e.x, e.y, 6, ["#ffffff", "#c9d8ff"], { speed: 26, size: 0.7 });
        } else if (e.kind === "power") {
          sfx.sparkle();
          const { hue, text } = POWERS[e.power.kind];
          fx.ring(e.power.x, PADDLE_Y, 20, `rgb(${hue.tint})`, 54, 1);
          fx.burst(e.power.x, PADDLE_Y, 14, [hue.a, "#ffffff"], { speed: 50, size: 1.1, up: 26, gravity: 60 });
          floats.add(Math.max(21, Math.min(W - 21, e.power.x)), PADDLE_Y - 9, text, "#ffffff", 6.6);
          setLives(sim.lives);
        } else if (e.kind === "lost") {
          setLives(e.livesLeft);
          setCombo(0);
          hurtFlash(worldRef.current);
          shake.add(0.6);
          sfx.thud();
        } else if (e.kind === "level") {
          roundsRef.current.push({ points: levelScore + e.bonus, quality: Math.min(1, 0.5 + sim.lives / 6) });
          levelScore = 0;
          setScore(sim.score);
          sfx.solved();
          hop(null, 26);
          for (let n = 0; n < 5; n++) fx.ring(W / 2, H * 0.42, 28, BRICKS[n]!.a, 40 + n * 18, 1.4);
          setBanner({ n: now, text: `Level ${e.level} clear`, sub: `+${e.bonus} bonus` });
          window.setTimeout(() => {
            setLevel(e.level + 1);
            setBanner({ n: performance.now(), text: `Level ${e.level + 1}` });
          }, 1500);
        } else if (e.kind === "over") {
          if (levelScore) roundsRef.current.push({ points: levelScore, quality: 0.3 });
          setOver(true);
        }
      }
      if (sim.level !== wallOf) {
        wallOf = sim.level;
        builtAt = now;
        shaken.clear();
      }
      const lowest = sim.balls[0];
      canvas.dataset.ball = lowest ? `${lowest.x.toFixed(1)},${lowest.y.toFixed(1)}` : "";
      canvas.dataset.bricks = String(sim.breakable);

      const scale = canvas.width / W;
      const [jx, jy] = shake.offset(dt, 1.6);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, jx * scale, jy * scale);

      pings = pings.filter((p) => now - p.at < 420);
      ctx.strokeStyle = "#c3e6ff";
      for (const p of pings) {
        const run = (now - p.at) / 420;
        ctx.globalAlpha = 1 - run;
        for (const m of [1, 0.55]) {
          ctx.lineWidth = 0.8 * m;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.6 + run * 8 * m, 0, TAU);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // The wall: a new one drops into place row by row, from the middle out. Light first, so it falls behind the bricks.
      for (const b of sim.bricks)
        if (b.kind === "power" && now - builtAt > 900) glow(ctx, b.x + BRICK_W / 2, b.y + BRICK_H / 2, 10 + Math.sin(now / 200) * 1.6, BRICKS[b.color]!.a, 0.8);
      for (const b of sim.bricks) {
        const cx = b.x + BRICK_W / 2;
        const late = 40 + (b.y - 14) * 9 + Math.abs(cx - W / 2) * 3;
        const t = Math.min(1, Math.max(0, (now - builtAt - late) / 340));
        if (!t) continue;
        const back = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
        const since = (now - (shaken.get(b) ?? -1e4)) / 1000;
        const cy = b.y + BRICK_H / 2 - (1 - back) * 26;
        const x = cx + (since < 0.3 ? Math.sin(since * 60) * (0.3 - since) * 4 : 0);
        const look: Look = b.kind === "tough" ? (b.hp > 1 ? "tough" : "cracked") : b.kind;
        const hue = look === "stone" ? STEEL : BRICKS[b.color]!;
        stamp(ctx, `brick-${look}${hue.a}`, x, cy, BRICK_W / 2, brickArt(hue, look), 1.12);
      }
      flashes = flashes.filter((f) => now - f.at < 170);
      for (const f of flashes) {
        const run = (now - f.at) / 170;
        const w = BRICK_W * (1 + run * 0.5);
        const h = BRICK_H * (1 + run * 0.9);
        ctx.fillStyle = `rgba(255,255,255,${1 - run})`;
        ctx.beginPath();
        ctx.roundRect(f.x - w / 2, f.y - h / 2, w, h, 1.4);
        ctx.fill();
      }

      for (const p of sim.powers) {
        const { hue } = POWERS[p.kind];
        glow(ctx, p.x, p.y, 10, hue.a, 0.95);
        ctx.fillStyle = `rgba(${hue.tint},0.75)`;
        for (const [dx, long] of [[-2.6, 7], [0, 11], [2.6, 8]] as const) {
          ctx.beginPath();
          ctx.moveTo(p.x + dx - 0.35, p.y - 3);
          ctx.lineTo(p.x + dx, p.y - 3 - long);
          ctx.lineTo(p.x + dx + 0.35, p.y - 3);
          ctx.fill();
        }
        stamp(ctx, `power-${p.kind}`, p.x, p.y, 5, capsule(p.kind), 1.1, Math.sin(now / 260 + p.x) * 0.12);
      }

      // The ball burns hotter the longer the run without touching the paddle.
      const heat = Math.min(1, sim.combo / 12);
      const fire = sim.slow > 0 ? HUES.ice : heat > 0.6 ? HUES.pink : heat > 0.24 ? HUES.orange : GOLD;
      for (const b of tails.keys()) if (!sim.balls.includes(b)) tails.delete(b);
      if (sim.wait > 0 && !sim.over) {
        // About to go: dots show which way.
        const b = lowest;
        if (b)
          for (let i = 0; i < 6; i++) {
            const d = 5 + i * 4.4 + ((now / 70) % 4.4);
            ctx.globalAlpha = Math.max(0, 1 - d / 32) * 0.9;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(b.x + b.vx * d, b.y + b.vy * d, 0.75, 0, TAU);
            ctx.fill();
          }
        ctx.globalAlpha = 1;
      }
      for (const b of sim.balls) {
        let tail = tails.get(b);
        if (!tail) tails.set(b, (tail = new Tail(170)));
        if (sim.wait <= 0) tail.push(b.x, b.y, now);
        tail.draw(ctx, fire.a, BALL_R * 1.4, 0.55);
        tail.draw(ctx, "#fff6d0", BALL_R * 0.8, 0.9);
        (sim.slow > 0 ? glow : sunglow)(ctx, b.x, b.y, BALL_R * (4.2 + heat * 2), fire.a, 0.95);
        orb(ctx, b.x, b.y, BALL_R * 1.25, fire);
      }

      // Paddle.
      squash = Math.max(0, squash - dt * 6);
      wide += (sim.paddleW - wide) * Math.min(1, dt * 14);
      const hue = sim.wide > 0 && !(sim.wide < 2.5 && Math.floor(now / 125) % 2) ? HUES.green : VIOLET;
      const pw = wide * (1 + squash * 0.08);
      const px = sim.paddle - pw / 2;
      const py = PADDLE_Y + squash * 0.9;
      glow(ctx, sim.paddle, PADDLE_Y + 3, pw * 0.72, hue.a, 0.7);
      slab(ctx, px, py, pw, PADDLE_H + 1.5, 2.2, hue, 1.3);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.roundRect(px + 2, py + 0.65, pw - 4, 0.6, 0.3);
      ctx.fill();
      // Lamps at the ends: that is where it sends the ball wide.
      for (const side of [-1, 1]) orb(ctx, sim.paddle + side * (pw / 2 - 1.7), py + PADDLE_H / 2 + 0.1, 0.95, GOLD);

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
    let dir = 0;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const sim = simRef.current;
      if (sim && dir) sim.movePaddle(sim.paddle + dir * 150 * ((now - last) / 1000));
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") (dir = -1), e.preventDefault();
      if (e.key === "ArrowRight") (dir = 1), e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if ((e.key === "ArrowLeft" && dir < 0) || (e.key === "ArrowRight" && dir > 0)) dir = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const steer = (e: React.PointerEvent) => simRef.current?.movePaddle(toWorld(e, fieldRef.current!, W, H).x);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = roundsRef.current;
      onFinish({
        score: simRef.current?.score ?? all.reduce((sum, r) => sum + r.points, 0),
        rounds: all.length ? all : [{ points: 0, quality: 0 }],
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const mult = Math.min(8, 1 + Math.floor(combo / 3));
  return (
    <div className={a.game}>
      <GameHud
        round={level}
        label="Level"
        prompt={over ? <span className={a.bad}>Game over</span> : mult >= 2 ? <span className={a.good}>Combo ×{mult}</span> : "Break every gem brick"}
        score={score}
        lives={{ left: lives, total: Math.max(LIVES, lives) }}
      />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          steer(e);
        }}
        onPointerMove={steer}
      >
        <div ref={worldRef} className={`${k.stage} ${a.field} ${a.world} ${s.hall}`}>
          {[level - 1, level].map((n) => (
            <span key={n} className={s.sky} style={{ "--glow": SKIES[(n + SKIES.length - 1) % SKIES.length]!.tint, "--deep": SKIES[(n + SKIES.length - 1) % SKIES.length]!.hi } as React.CSSProperties} />
          ))}
          <span className={s.heat} style={{ opacity: Math.min(1, (mult - 1) / 4) }} />
          <div ref={fieldRef} className={`${a.inner} ${s.tube}`}>
            <svg ref={pipesRef} className={s.pipes} viewBox={`0 0 ${W} ${H}`} fill="none" strokeLinecap="round" aria-hidden>
              <path d={PIPES.far} fill="#ffffff" opacity="0.13" />
              <path d={PIPES.farShine} stroke="#ffffff" strokeWidth="0.9" opacity="0.24" />
              <path d={PIPES.near} fill="#ffffff" opacity="0.2" />
              {PIPES.lit.map((p) => (
                <g key={p.x} data-hue={p.hue.a} data-free={p.free}>
                  <rect x={p.x} y={p.y} width={p.w} height={H - p.y + 40} fill={p.hue.b} />
                  <rect x={p.x} y={p.y} width={p.w * 0.55} height={H - p.y + 40} fill={p.hue.a} />
                  <ellipse cx={p.x + p.w / 2} cy={p.y} rx={p.w / 2} ry="1.5" fill={`rgb(${p.hue.tint})`} />
                </g>
              ))}
              <path d={PIPES.nearShine} stroke="#ffffff" strokeWidth="1.3" opacity="0.6" />
            </svg>
            <canvas ref={canvasRef} className={a.canvas} data-testid="ricochet-field" aria-label="Ricochet field. Move your finger or mouse left and right to move the paddle." />
          </div>
          {banner && (
            <span key={banner.n} className={a.banner}>
              <b>{banner.text}</b>
              {banner.sub && <small>{banner.sub}</small>}
            </span>
          )}
        </div>
      </div>
      <p className={k.hint}>
        Hit with the paddle&apos;s edge to send the ball wide.<span className={k.keys}> Move the mouse, or use ← →.</span>
      </p>
    </div>
  );
}
