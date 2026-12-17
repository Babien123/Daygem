"use client";

import { useEffect, useRef, useState } from "react";

type Box = [number, number, number, number];

/** A viewBox that glides to each new target (a camera move between rounds). */
export function useAnimatedViewBox(target: Box, ms = 750): Box {
  const [box, setBox] = useState<Box>(target);
  const current = useRef<Box>(target);
  const key = target.map((v) => v.toFixed(2)).join(",");
  useEffect(() => {
    const from = current.current;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      current.current = target;
      setBox(target);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = 1 - (1 - t) ** 3;
      const b = from.map((v, i) => v + (target[i]! - v) * e) as Box;
      current.current = b;
      setBox(b);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ms]);
  return box;
}
