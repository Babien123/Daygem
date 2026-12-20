"use client";

import { useEffect, useState } from "react";
import { sfx } from "@/platform/sfx";

/** Counts a score up from 0 with an ease-out. Respects reduced motion. */
/** With `sound`, it ticks as it climbs. */
export function ScoreCountUp({ value, durationMs = 900, sound = false }: { value: number; durationMs?: number; sound?: boolean }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    let lastBlip = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      if (sound && value > 0 && now - lastBlip > 55 && t < 1) {
        lastBlip = now;
        sfx.blip(t);
      }
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs, sound]);
  return <span className="num">{shown.toLocaleString("en-US")}</span>;
}
