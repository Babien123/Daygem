"use client";

import { useEffect, useRef, useState } from "react";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { flameLevel, flameStrength } from "@/platform/streak";
import { createFlame, type FlameLevel } from "./flame-gl";
import s from "./LiveFlame.module.css";

/** Idle and peak heights (the box in the layout is `idle` tall), and the canvas the fire may use. */
const SIZES = {
  small: { idle: 30, idleW: 27, peak: 112, peakW: 62, w: 150, h: 190, base: 32, box: 22, fall: 0.5 },
  big: { idle: 118, idleW: 88, peak: 212, peakW: 142, w: 360, h: 380, base: 70, box: 96, fall: 0.85 },
} as const;

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A burning streak flame. Cold and grey until `lit`, then it leaps up, sinks back and keeps burning.
 * The canvas is larger than its box and takes no part in the layout or in taps.
 */
export function LiveFlame({ days, big = false, lit = true, paused = false }: { days: number; big?: boolean; lit?: boolean; paused?: boolean }) {
  const o = big ? SIZES.big : SIZES.small;
  const level = flameLevel(Math.max(1, days)) as FlameLevel;
  // The longer the streak, the taller and wider it burns.
  const k = flameStrength(days);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [plain, setPlain] = useState(false);
  const on = useRef(lit);
  on.current = lit;
  const held = useRef(paused);
  held.current = paused;
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const flame = createFlame(el, o, level, Math.min(big ? 1.75 : 2.5, window.devicePixelRatio || 1));
    if (!flame) {
      setPlain(true);
      return;
    }
    const calm = still();
    let raf = 0;
    let last = 0;
    let t = 2;
    let since = -1;
    let seen = true;
    let slow = 0;
    let frames = 0;
    let drawn = false;
    const paint = (now: number) => {
      raf = window.requestAnimationFrame(paint);
      const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0;
      const burning = on.current;
      // Nothing moves while it is cold, covered, out of sight, or when motion is turned down: one picture is
      // enough. A machine that struggled with the leap gets a still flame after it.
      if (drawn && (!seen || held.current || (slow > 6 && since > 3) || (!burning && since < 0) || (calm && since >= 0))) {
        last = now;
        return;
      }
      // Once it has settled, every other frame is plenty.
      if (since > 3 && dt < 0.026) return;
      if (last && since >= 0 && since < 1 && frames++ < 14 && now - last > 40) slow++;
      if (slow === 6) {
        slow++;
        flame.scale(0.5);
      }
      last = now;
      if (burning) since = since < 0 ? 0 : since + dt;
      let leap = 0;
      if (since >= 0 && !calm) {
        const up = Math.min(1, since / 0.2);
        leap = since < 0.2 ? 1 - (1 - up) ** 3 : Math.exp(-(since - 0.2) / o.fall);
      }
      const breath = since > 0 ? 1 + Math.sin(since * 2.1) * 0.03 : 1;
      t += dt * (1 + leap * 0.7);
      flame.draw({
        t,
        h: k * ((since < 0 ? o.idle * 0.82 : o.idle * breath) + (o.peak - o.idle) * leap),
        w: k * ((since < 0 ? o.idleW * 0.86 : o.idleW) + (o.peakW - o.idleW) * leap),
        heat: since < 0 ? 0 : calm ? 1 : Math.min(1, since / 0.05) * (1 + leap * 0.8),
      });
      drawn = true;
    };
    raf = window.requestAnimationFrame(paint);
    const eye = new IntersectionObserver(([e]) => (seen = !!e?.isIntersecting), { rootMargin: "80px" });
    eye.observe(el);
    return () => {
      window.cancelAnimationFrame(raf);
      eye.disconnect();
      flame.dispose();
    };
  }, [level, big, o, k]);

  return (
    <i className={s.box} style={{ width: o.box, height: big ? Math.round(o.idle * k) : o.box }} data-lit={lit || undefined} data-big={big || undefined} aria-hidden>
      {plain ? (
        <StreakFlame streak={lit ? Math.max(1, days) : 0} size={big ? 96 : 22} />
      ) : (
        // A new level needs new colours, and a disposed canvas can't be drawn on again.
        <canvas key={`${level}:${k}`} ref={canvas} className={s.fire} style={{ width: o.w, height: o.h, marginLeft: -o.w / 2, bottom: -o.base + (big ? 8 : 1) }} />
      )}
    </i>
  );
}
