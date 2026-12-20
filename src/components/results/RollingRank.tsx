"use client";

import { useEffect, useRef, useState } from "react";
import { ordinalSuffix } from "@/platform/rank";
import { sfx } from "@/platform/sfx";

/**
 * A place that rolls down from last to yours and brakes at the end ("248th … 14th, 13th, 12th").
 * Ticks on the last few steps. `skip` or reduced motion shows the final place at once.
 */
export function RollingRank({ rank, from, go, skip, durationMs = 900, onLand }: { rank: number; from: number; go: boolean; skip: boolean; durationMs?: number; onLand?: () => void }) {
  const [n, setN] = useState(from);
  const landed = useRef(false);
  const land = useRef(onLand);
  land.current = onLand;
  useEffect(() => {
    const done = () => {
      setN(rank);
      if (!landed.current) {
        landed.current = true;
        land.current?.();
      }
    };
    if (!go) return;
    if (skip || from <= rank || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    const t0 = performance.now();
    let last = from;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / durationMs);
      // Quartic ease-out: most of the field flies past, the last places come one by one.
      const v = Math.round(from - (from - rank) * (1 - Math.pow(1 - t, 4)));
      if (v !== last) {
        last = v;
        if (t > 0.55) sfx.tick();
        setN(v);
      }
      if (t < 1) raf = requestAnimationFrame(step);
      else done();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [rank, from, go, skip, durationMs]);
  return (
    <>
      <span className="num">{n.toLocaleString("en-US")}</span>
      {ordinalSuffix(n)}
    </>
  );
}
