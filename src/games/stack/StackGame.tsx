"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { fitCanvas, Floaters, glow, Particles, stamp } from "@/games/kit/arcade";
import { runLoop } from "@/games/kit/arcade-loop";
import { GameHud } from "@/games/kit/GameHud";
import { Scene } from "@/games/kit/Scene";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createLevels, drop, FIELD, PERFECT, type Placed, REGROW, scorePlace, slidePos, START_W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Stack.module.css";

const TAU = Math.PI * 2;
/** Everything is in field units, up is minus, and 0 is the top of the block on the ground. */
const HIGH = 8;
/** A block's depth, seen a little from the right and above. */
const DEEP = 7;
const RISE = 4.6;
/** How far over the tower the next block slides. */
const HOVER = 4;
/** What you see below the tower's foot. */
const FOOT = 26;
const MIDDLE = FIELD / 2 + DEEP / 2;

/** Violet at the foot, by way of pink and red to gold, then back: always warm against a sky that is always cool. */
const TONES = Array.from({ length: 202 }, (_, i) => {
  const lap = i % 44;
  const hue = 275 + (lap <= 22 ? lap : 44 - lap) * 6;
  const tone = (turn: number, sat: number, light: number) => `hsl(${(hue + turn) % 360} ${sat}% ${light}%)`;
  return { top: tone(6, 100, 80), hi: tone(2, 94, 65), lo: tone(-5, 86, 51), side: tone(-14, 80, 38), spark: tone(0, 100, 72) };
});

function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, level: number, high = HIGH) {
  const t = TONES[Math.min(level, TONES.length - 1)]!;
  const face = (color: string, ...p: number[]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
    ctx.fill();
  };
  face(t.side, x + w, y, x + w + DEEP, y - RISE, x + w + DEEP, y - RISE + high, x + w, y + high);
  face(t.top, x, y, x + DEEP, y - RISE, x + w + DEEP, y - RISE, x + w, y);
  const l = ctx.createLinearGradient(0, y, 0, y + high);
  l.addColorStop(0, t.hi);
  l.addColorStop(1, t.lo);
  ctx.fillStyle = l;
  ctx.fillRect(x, y, w, high);
  // Light along the edges that catch it, and a shine over the front.
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 0.55;
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w + DEEP, y - RISE);
  ctx.stroke();
  if (w > 7) {
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.beginPath();
    ctx.roundRect(x + 1.8, y + 1.5, w - 3.6, 1.1, 0.55);
    ctx.fill();
  }
}

function cloud(g: CanvasRenderingContext2D) {
  const puffs = [[-0.62, 0.1, 0.24], [-0.3, -0.06, 0.32], [0.1, -0.16, 0.38], [0.46, 0.02, 0.28], [0.72, 0.14, 0.2]] as const;
  for (const [color, dy] of [["#b9d6ff", 0.07], ["#ffffff", 0]] as const) {
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y, r] of puffs) {
      g.moveTo(x + r, y + dy);
      g.arc(x, y + dy, r, 0, TAU);
    }
    g.fill();
    g.beginPath();
    g.roundRect(-0.86, 0.06 + dy, 1.78, 0.28, 0.14);
    g.fill();
  }
}

function balloon(g: CanvasRenderingContext2D) {
  const stripes = ["#ff5f8f", "#ffd35c", "#ff5f8f", "#ffd35c", "#ff5f8f"];
  stripes.forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    const wide = 0.62 * (1 - i / 5);
    g.moveTo(-wide, -0.42);
    g.bezierCurveTo(-wide, -1.18, wide, -1.18, wide, -0.42);
    g.bezierCurveTo(wide, 0, 0.16, 0.26, 0.14, 0.44);
    g.lineTo(-0.14, 0.44);
    g.bezierCurveTo(-0.16, 0.26, -wide, 0, -wide, -0.42);
    g.fill();
  });
  g.strokeStyle = "#fff4d8";
  g.lineWidth = 0.035;
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(side * 0.13, 0.44);
    g.lineTo(side * 0.12, 0.7);
  }
  g.stroke();
  g.fillStyle = "#c9742c";
  g.beginPath();
  g.roundRect(-0.15, 0.68, 0.3, 0.22, 0.05);
  g.fill();
}

function planet(g: CanvasRenderingContext2D) {
  const ring = (from: number, to: number) => {
    g.strokeStyle = "#ffe0a0";
    g.lineWidth = 0.13;
    g.beginPath();
    g.ellipse(0, 0, 0.98, 0.3, -0.35, from, to);
    g.stroke();
  };
  ring(Math.PI, TAU);
  const l = g.createRadialGradient(-0.2, -0.24, 0.04, 0, 0, 0.6);
  l.addColorStop(0, "#ffe3f0");
  l.addColorStop(0.45, "#ff8fc0");
  l.addColorStop(1, "#d9408e");
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 0.58, 0, TAU);
  g.fill();
  ring(0, Math.PI);
}

/** Scattered, but the same every time. */
const spread = (i: number, salt: number) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const CLOUDS = Array.from({ length: 26 }, (_, i) => ({ x: spread(i, 1), y: -34 - i * 17 - spread(i, 2) * 12, r: 15 + spread(i, 3) * 13, drift: 0.8 + spread(i, 4) }));
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: spread(i, 5), y: spread(i, 6), r: 0.28 + spread(i, 7) * 0.5, p: i }));

/** How many blocks up the sky turns violet, then to northern lights, then to space. */
const SKY_FROM = [3, 17, 36];

interface Block {
  x: number;
  w: number;
}
interface Falling extends Block {
  level: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
}

export function StackGame({ seed, onFinish }: GameViewProps) {
  const levels = useMemo(() => createLevels(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const landRef = useRef<HTMLDivElement>(null);
  const skiesRef = useRef<(HTMLSpanElement | null)[]>([]);
  const [height, setHeight] = useState(0);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [run, setRun] = useState(0);
  const [over, setOver] = useState(false);
  /** What the drawing reads every frame. */
  const game = useRef({
    tower: [{ x: (FIELD - START_W) / 2, w: START_W }] as Block[],
    start: 0,
    run: 0,
    over: false,
    falling: [] as Falling[],
    fx: new Particles(),
    floats: new Floaters(),
    landed: { at: -1e4, perfect: false, x: 0, w: 0 },
  });
  const placedRef = useRef<Placed[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    gameStart.current = game.current.start = performance.now();
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = placedRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 2000);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const place = useCallback(() => {
    const g = game.current;
    if (g.over) return;
    const now = performance.now();
    const top = g.tower[g.tower.length - 1]!;
    const level = g.tower.length;
    const x = slidePos(levels[Math.min(level - 1, levels.length - 1)]!, top.w, now - g.start);
    const d = drop(top, x, top.w);
    const y = -level * HIGH;
    if (d.cut) {
      const side = d.cut.x < top.x ? -1 : 1;
      g.falling.push({ ...d.cut, level, y: y - HOVER, vx: side * 16, vy: -14, turn: 0, spin: side * (d.kept ? 2.6 : 1.4) });
      const edge = side < 0 ? top.x : top.x + top.w;
      if (d.kept) g.fx.burst(edge, y + HIGH / 2, 12, [TONES[level]!.spark, "#ffffff"], { speed: 34, size: 0.9, shape: 1, gravity: 80 });
    }
    if (!d.kept) {
      sfx.thud();
      g.over = true;
      setOver(true);
      return;
    }
    g.run = d.perfect ? g.run + 1 : 0;
    let kept = d.kept;
    // Three perfects in a row and the block grows back a little.
    if (d.perfect && g.run >= 3) {
      const w = Math.min(START_W, kept.w + REGROW);
      kept = { x: Math.max(0, Math.min(FIELD - w, kept.x - (w - kept.w) / 2)), w };
    }
    placedRef.current = [...placedRef.current, scorePlace(d.perfect, g.run)];
    g.tower.push(kept);
    g.landed = { at: now, perfect: d.perfect, x: kept.x, w: kept.w };
    g.start = now;
    if (d.perfect) {
      sfx.correct(Math.min(5, g.run));
      for (const at of [kept.x, kept.x + kept.w]) g.fx.burst(at, y + HIGH / 2, 9 + g.run * 3, ["#ffe27a", "#ffffff", TONES[level]!.spark], { speed: 44 + g.run * 5, size: 1.1, gravity: 50, up: 12 });
      g.floats.add(kept.x + kept.w / 2 + DEEP / 2, y - 20, `Perfect${g.run > 1 ? ` ×${g.run}` : ""}`, "#ffe27a", 9);
    } else {
      sfx.place();
      g.fx.burst(kept.x + kept.w / 2, y + HIGH, 10, "#ffffff", { speed: 26, size: 0.7, up: 4 });
    }
    setPlaced(placedRef.current);
    setRun(g.run);
    setHeight(level);
  }, [levels]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== "Enter") return;
      e.preventDefault();
      place();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [place]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const stopFit = fitCanvas(canvas);
    const g = game.current;
    /** How far the view has climbed, and how far it has stepped back once the game is over. */
    let cam = 0;
    let zoom = 1;
    let wide = START_W;
    let ended = 0;
    const stopLoop = runLoop((dt, now) => {
      const cw = canvas.width;
      const ch = canvas.height;
      const level = g.tower.length;
      const top = g.tower[level - 1]!;
      // At least the whole width a block slides over, and enough height to see a dozen floors.
      const unit = Math.min(cw / (FIELD + DEEP + 3), ch / (cw > ch ? 138 : 122));
      const tall = ch / unit;
      if (g.over) ended += dt;
      const back = ended > 0.45;
      const climb = back ? 0 : Math.max(0, level * HIGH + FOOT + HOVER - tall * 0.62);
      cam += (climb - cam) * Math.min(1, dt * (back ? 3.4 : 7));
      zoom += ((back ? Math.min(1, tall / (level * HIGH + FOOT + 26)) : 1) - zoom) * Math.min(1, dt * 3.4);

      const up = cam / HIGH;
      SKY_FROM.forEach((from, i) => {
        const el = skiesRef.current[i];
        if (el) el.style.opacity = Math.max(0, Math.min(1, (up - from) / 9)).toFixed(3);
      });
      if (landRef.current) landRef.current.style.transform = `translateY(${((cam * 0.5 * unit) / (cw / canvas.clientWidth || 1)).toFixed(1)}px)`;

      const view = (pace: number, z = zoom) => ctx.setTransform(unit * z, 0, 0, unit * z, cw / 2 - MIDDLE * unit * z, ch + (cam * pace - FOOT) * unit * z);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      // Stars come out as you climb.
      const night = Math.max(0, Math.min(1, (up - 6) / 10));
      if (night > 0) {
        ctx.fillStyle = "#ffffff";
        for (const star of STARS) {
          ctx.globalAlpha = night * (0.45 + 0.5 * Math.sin(now / 700 + star.p * 2.1));
          if (ctx.globalAlpha < 0.05 || star.y > 0.9) continue;
          const y = (star.y * ch + cam * unit * 0.12) % ch;
          ctx.beginPath();
          ctx.arc(star.x * cw, y, star.r * unit, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      const half = cw / unit / 2;
      view(0.55, 1);
      const seen = (y: number, r: number) => y + cam * 0.55 > FOOT - tall - r && y + cam * 0.55 < FOOT + r;
      if (seen(-420, 40)) stamp(ctx, "stack-planet", MIDDLE + Math.min(half - 20, 74) * (half > 70 ? 1 : 0.55), -420, 22, planet, 1.15);
      if (seen(-150, 30)) stamp(ctx, "stack-balloon", MIDDLE - Math.min(half - 12, 78) * (half > 70 ? 1 : 0.92) + Math.sin(now / 2600) * 3, -150 + Math.sin(now / 1900) * 2, half > 70 ? 17 : 12, balloon, 1.15);
      for (const c of CLOUDS) {
        if (!seen(c.y, c.r)) continue;
        const span = half * 2 + c.r * 2;
        const x = MIDDLE - half - c.r + ((c.x * span + (now / 1000) * c.drift) % span);
        ctx.globalAlpha = 0.82;
        stamp(ctx, "stack-cloud", x, c.y, c.r, cloud, 1.1);
      }
      ctx.globalAlpha = 1;

      view(1);
      // The square the tower stands on.
      if (cam < 40) {
        const ground = ctx.createLinearGradient(0, HIGH + 2, 0, FOOT);
        ground.addColorStop(0, "#3f7ef6");
        ground.addColorStop(1, "#2a5fe2");
        ctx.fillStyle = ground;
        ctx.fillRect(MIDDLE - (half + 4) / zoom, HIGH + 2, ((half + 4) * 2) / zoom, 240);
        for (const [rx, ry, dy, color] of [
          [56, 10, 5.4, "#1f4fce"],
          [56, 10, 3, "#7fb4ff"],
          [51, 8.6, 3, "#5594ff"],
          [36, 6, 3, "#6ba5ff"],
        ] as const) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(MIDDLE, HIGH + dy, rx, ry, 0, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(20,50,170,0.4)";
        ctx.beginPath();
        ctx.ellipse(MIDDLE + 5, HIGH + 1.6, START_W * 0.66, 4.4, 0, 0, TAU);
        ctx.fill();
      }

      // Light from above on the top of the tower.
      const aimed = g.tower[level - 1]!;
      if (!g.over) {
        const y = -(level - 1) * HIGH;
        const beam = ctx.createLinearGradient(0, y, 0, y - 78);
        beam.addColorStop(0, "rgba(255,250,214,0.5)");
        beam.addColorStop(1, "rgba(255,250,214,0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(aimed.x, y);
        ctx.lineTo(aimed.x, y - 78);
        ctx.lineTo(aimed.x + aimed.w + DEEP, y - 78);
        ctx.lineTo(aimed.x + aimed.w + DEEP, y - RISE);
        ctx.lineTo(aimed.x + aimed.w, y);
        ctx.fill();
      }

      const since = (now - g.landed.at) / 1000;
      const lowest = Math.max(0, Math.floor((cam - FOOT) / HIGH) - 1);
      const x = slidePos(levels[Math.min(level - 1, levels.length - 1)]!, top.w, now - g.start);
      for (let i = lowest; i < level; i++) {
        const b = g.tower[i]!;
        let y = -i * HIGH;
        let high = HIGH;
        if (i === level - 1 && i > 0 && since < 0.32) {
          // Falls the last bit, and gives a little under its own weight.
          const fall = Math.min(1, since / 0.07);
          y -= HOVER * (1 - fall * fall);
          const give = since > 0.07 ? Math.sin(Math.min(1, (since - 0.07) / 0.22) * Math.PI) * 1.5 : 0;
          high -= give;
          y += give;
        }
        block(ctx, b.x, y, b.w, i, high);
      }
      if (g.landed.perfect && since < 0.5) {
        const y = -(level - 1) * HIGH;
        const out = since / 0.5;
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.85 - since * 4.2)})`;
        ctx.fillRect(g.landed.x, y, g.landed.w, HIGH);
        ctx.strokeStyle = `rgba(255,255,255,${1 - out})`;
        ctx.lineWidth = 1.6 * (1 - out) + 0.3;
        const grow = 1.5 + out * 13;
        ctx.beginPath();
        ctx.roundRect(g.landed.x - grow, y - RISE - grow * 0.6, g.landed.w + DEEP + grow * 2, HIGH + RISE + grow * 1.2, 2 + grow * 0.4);
        ctx.stroke();
      }

      // The next block, its shadow on the tower and its speed behind it.
      wide += (top.w - wide) * Math.min(1, dt * 20);
      if (!g.over) {
        const y = -level * HIGH - HOVER;
        const from = Math.max(x, top.x);
        const to = Math.min(x + top.w, top.x + top.w);
        if (to > from) {
          const ty = -(level - 1) * HIGH;
          ctx.fillStyle = "rgba(60,16,130,0.34)";
          ctx.beginPath();
          ctx.moveTo(from, ty);
          ctx.lineTo(from + DEEP, ty - RISE);
          ctx.lineTo(to + DEEP, ty - RISE);
          ctx.lineTo(to, ty);
          ctx.fill();
        }
        const ahead = slidePos(levels[Math.min(level - 1, levels.length - 1)]!, top.w, now - g.start + 16);
        const way = Math.sign(ahead - x) || 1;
        const tailAt = way > 0 ? x : x + top.w + DEEP;
        for (let i = 0; i < 4; i++) {
          const long = 13 + ((i * 7) % 11);
          const ly = y - 1.4 + i * 2.5;
          const streak = ctx.createLinearGradient(tailAt, 0, tailAt - way * long, 0);
          streak.addColorStop(0, "rgba(255,255,255,0.8)");
          streak.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = streak;
          ctx.fillRect(way > 0 ? tailAt - long - 1 : tailAt + 1, ly, long, 0.7);
        }
        glow(ctx, x + top.w / 2 + DEEP / 2, y + HIGH / 2, 12 + top.w * 0.55, "#ffffff", 0.42);
        block(ctx, x, y, top.w, level);
        const board = boardRef.current;
        if (board) board.dataset.ready = Math.abs(x - top.x) <= PERFECT * 0.7 ? "1" : "0";
      }

      for (let i = g.falling.length - 1; i >= 0; i--) {
        const f = g.falling[i]!;
        f.vy += 230 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.turn += f.spin * dt;
        if (f.y > 60 + FOOT || f.y + cam > FOOT + 40) {
          g.falling.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(f.x + f.w / 2, f.y + HIGH / 2);
        ctx.rotate(f.turn);
        block(ctx, -f.w / 2, -HIGH / 2, f.w, f.level);
        ctx.restore();
      }
      g.fx.update(dt);
      g.fx.draw(ctx);
      g.floats.update(dt);
      g.floats.draw(ctx);
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [levels]);

  const perfects = placed.filter((p) => p.perfect).length;
  return (
    <div className={a.game}>
      <GameHud round={height} label="Height" prompt={over ? <span className={a.bad}>Missed!</span> : run >= 2 ? <span className={a.good}>Perfect ×{run}</span> : "Tap to drop the block"} score={sumPoints(placed)} />
      <div
        ref={boardRef}
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          place();
        }}
        data-testid="stack-board"
        role="button"
        aria-label="Drop the block"
        tabIndex={0}
      >
        <div className={`${k.stage} ${a.field} ${s.sky}`}>
          {[s.dusk, s.aurora, s.space].map((c, i) => (
            <span key={i} ref={(el) => void (skiesRef.current[i] = el)} className={`${s.above} ${c}`} />
          ))}
          <div ref={landRef} className={s.land}>
            <Scene kind="city" />
          </div>
          <canvas ref={canvasRef} className={a.canvas} aria-hidden />
          <span className={`num ${s.height}`} key={height} aria-hidden>
            {height}
          </span>
        </div>
      </div>
      <p className={k.hint}>{over ? `${height} blocks · ${perfects} perfect` : "What hangs over is cut off. Three perfects in a row and the block grows back."}</p>
    </div>
  );
}
