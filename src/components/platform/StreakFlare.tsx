"use client";

import { useEffect, useRef, useState } from "react";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { sfx } from "@/platform/sfx";
import { flameLevel } from "@/platform/streak";
import s from "./StreakFlare.module.css";

/**
 * The streak catching fire on the results screen. A new day gives a short flare around a small flame;
 * a rescued streak a tall blaze with embers around a large one. It starts cold and stays lit afterwards.
 * Drawn on a canvas that is taller than the flame itself and never takes part in the layout or in taps.
 */
const SIZES = {
  small: { flame: 22, w: 170, h: 190, base: 28, spread: 9, r: 16, rise: 165, rate: 95, burst: 20, embers: 10, ms: 1000 },
  big: { flame: 92, w: 380, h: 330, base: 60, spread: 34, r: 40, rise: 240, rate: 130, burst: 44, embers: 46, ms: 1900 },
} as const;

type Rgb = readonly [number, number, number];
/** Hottest to coolest, one ramp per flame level (see StreakFlame's colours). */
const RAMPS: Record<1 | 2 | 3 | 4 | 5, readonly Rgb[]> = {
  1: [[255, 226, 150], [255, 150, 60], [240, 84, 30], [130, 26, 12]],
  2: [[255, 222, 140], [255, 138, 48], [235, 70, 24], [120, 22, 12]],
  3: [[255, 242, 190], [255, 190, 70], [250, 120, 30], [140, 40, 12]],
  4: [[255, 255, 245], [255, 236, 175], [255, 180, 90], [150, 70, 30]],
  5: [[246, 238, 255], [196, 160, 255], [140, 84, 246], [60, 26, 130]],
};
const STEPS = 12;

function sprites(level: 1 | 2 | 3 | 4 | 5): HTMLCanvasElement[] {
  const ramp = RAMPS[level];
  return Array.from({ length: STEPS }, (_, i) => {
    const x = (i / (STEPS - 1)) * (ramp.length - 1);
    const a = ramp[Math.floor(x)]!;
    const b = ramp[Math.min(ramp.length - 1, Math.floor(x) + 1)]!;
    const c = a.map((v, k) => Math.round(v + (b[k]! - v) * (x % 1))).join(",");
    const el = document.createElement("canvas");
    el.width = el.height = 64;
    const g = el.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${c},0.85)`);
    grad.addColorStop(0.45, `rgba(${c},0.34)`);
    grad.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return el;
  });
}

interface Puff {
  ember: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  phase: number;
}

/** Runs one flare on the canvas; returns a stop function. */
function burn(el: HTMLCanvasElement, big: boolean, level: 1 | 2 | 3 | 4 | 5): () => void {
  const o = big ? SIZES.big : SIZES.small;
  const g = el.getContext("2d");
  if (!g) return () => {};
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  el.width = o.w * dpr;
  el.height = o.h * dpr;
  g.scale(dpr, dpr);
  const art = sprites(level);
  const puffs: Puff[] = [];
  const cx = o.w / 2;
  const floor = o.h - o.base;
  const spread = () => (Math.random() + Math.random() - 1) * o.spread;
  const flame = (power: number) => {
    const x = spread();
    puffs.push({ ember: false, x, y: 0, vx: x * 0.5, vy: o.rise * (0.55 + Math.random() * 0.75) * power, r: o.r * (0.65 + Math.random() * 0.6) * (0.6 + 0.4 * power), age: 0, life: 0.42 + Math.random() * 0.4, phase: Math.random() * 6.28 });
  };
  const ember = () => {
    puffs.push({ ember: true, x: spread(), y: Math.random() * o.r, vx: (Math.random() - 0.5) * o.w * 0.75, vy: o.rise * (0.6 + Math.random() * 0.8), r: big ? 1.4 + Math.random() * 1.8 : 0.9 + Math.random() * 1, age: 0, life: 0.6 + Math.random() * (big ? 1 : 0.5), phase: Math.random() * 6.28 });
  };
  for (let i = 0; i < o.burst; i++) flame(1);
  for (let i = 0; i < o.embers * 0.6; i++) ember();
  let left = o.embers * 0.4;
  let owed = 0;
  let last = 0;
  let clock = 0;
  let raf = 0;
  const frame = (now: number) => {
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0.016;
    last = now;
    clock += dt;
    const p = (clock * 1000) / o.ms;
    if (p < 1) {
      // Strongest at the start, sinking into the flame that stays.
      const power = 1 - p * 0.72;
      owed += o.rate * power * dt;
      while (owed >= 1) {
        owed--;
        flame(power);
      }
      if (left > 0 && Math.random() < dt * 16) {
        left--;
        ember();
      }
    }
    g.clearRect(0, 0, o.w, o.h);
    g.globalCompositeOperation = "lighter";
    for (let i = puffs.length - 1; i >= 0; i--) {
      const f = puffs[i]!;
      f.age += dt;
      const t = f.age / f.life;
      if (t >= 1) {
        puffs.splice(i, 1);
        continue;
      }
      if (f.ember) f.vy *= 1 - dt * 0.9;
      // Tongues: the fire narrows as it climbs, and sways a little.
      else f.vx -= f.x * dt * (big ? 5 : 9);
      f.x += (f.vx + Math.sin(f.phase + clock * 9) * o.r * (f.ember ? 1.2 : 0.8)) * dt;
      f.y += f.vy * dt;
      const r = f.ember ? f.r * (1 - t * 0.5) * 2.4 : f.r * (1 - t * 0.78);
      g.globalAlpha = f.ember ? (1 - t) * 0.95 : Math.min(1, t * 9) * (1 - t) * 0.72;
      g.drawImage(art[Math.min(STEPS - 1, Math.floor((f.ember ? t * 0.6 : t) * STEPS))]!, cx + f.x - r, floor - f.y - r, r * 2, r * 2);
    }
    if (p < 1 || puffs.length) raf = window.requestAnimationFrame(frame);
    else g.clearRect(0, 0, o.w, o.h);
  };
  raf = window.requestAnimationFrame(frame);
  return () => window.cancelAnimationFrame(raf);
}

/** The flame that stays after a rescue: three tongues, each swaying on its own beat. Colours come from the CSS. */
function BigFlame() {
  return (
    <svg className={s.tall} viewBox="0 0 100 120" width={77} height={92}>
      <path d="M52 4C58 26 84 40 86 72 87 98 70 116 50 116 30 116 13 99 14 75 15 58 26 50 30 34 37 40 40 46 41 54 50 42 55 24 52 4Z" />
      <path d="M51 44C54 58 72 66 72 86 72 104 62 114 50 114 38 114 28 104 28 88 28 78 35 72 37 62 42 66 44 70 45 75 50 67 53 57 51 44Z" />
      <path d="M50 76C52 84 61 88 61 99 61 108 56 113 50 113 44 113 39 108 39 100 39 92 47 88 50 76Z" />
    </svg>
  );
}

export function StreakFlare({ days, big = false, delayMs, skip = false, onLit }: { days: number; big?: boolean; delayMs: number; skip?: boolean; onLit?: () => void }) {
  const [lit, setLit] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lits = useRef(onLit);
  lits.current = onLit;
  // A tap that skips the reveal lights it at once.
  useEffect(() => {
    if (lit) return;
    const id = window.setTimeout(() => setLit(true), skip ? 0 : delayMs);
    return () => window.clearTimeout(id);
  }, [skip, delayMs, lit]);
  const level = flameLevel(Math.max(1, days)) as 1 | 2 | 3 | 4 | 5;
  const start = useRef(level);
  start.current = level;
  useEffect(() => {
    if (!lit) return;
    lits.current?.();
    sfx.flare(big);
    if (!canvas.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return burn(canvas.current, big, start.current);
  }, [lit, big]);
  const o = big ? SIZES.big : SIZES.small;
  return (
    <i className={s.flare} data-big={big || undefined} data-lit={lit || undefined} data-level={level} data-testid="streak-flare" aria-hidden>
      <i className={s.glow} />
      {big && <i className={s.ring} />}
      <canvas ref={canvas} className={s.fire} style={{ width: o.w, height: o.h, marginLeft: -o.w / 2, bottom: o.flame * 0.22 - o.base }} />
      <i className={s.flame}>
        {big ? <BigFlame /> : <StreakFlame streak={lit ? Math.max(1, days) : 0} size={o.flame} />}
      </i>
    </i>
  );
}
