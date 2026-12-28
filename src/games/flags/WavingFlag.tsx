"use client";

import { useEffect, useRef, useState } from "react";
import { useSize } from "@/games/kit/useSize";
import { flagRatio, flagSrc } from "./Flag";
import s from "./Flag.module.css";

/** Light and shade for the folds, ready made: from deep shade through nothing to bright. */
const DEEP = 120;
const FOLDS = Array.from({ length: DEEP * 2 + 1 }, (_, i) => {
  const v = (i - DEEP) / DEEP;
  return v < 0 ? `rgba(12, 8, 70, ${(-v * 0.36).toFixed(4)})` : `rgba(255, 255, 255, ${(v * 0.32).toFixed(4)})`;
});

/** How far the cloth is from its place, 0 at the pole and freer the further out: two waves of different length. */
const swing = (p: number, t: number) => (Math.sin(p * 7.6 - t * 4.1) + Math.sin(p * 13 - t * 5.9 + 1) * 0.3) * p ** 0.72;

/**
 * A flag in the wind, in its true proportions, hung by its left edge from the top left corner of its parent. Drawn on a
 * canvas as thin upright strips that ride on a wave, lit and shaded by how they lean. `gust` lets the wind pick up.
 * It hangs still, in folds, for players who have asked for less motion; if the picture can't be drawn it lies flat.
 */
export function WavingFlag({ code, label, gust = false, testId }: { code: string; label: string; gust?: boolean; testId?: string }) {
  const [box, size] = useSize();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);
  const wind = useRef(gust);
  wind.current = gust;
  const r = flagRatio(code);
  const air = 0.085; // of the flag's height, above and below, for the wave
  const w = Math.min(size.w, (size.h / (1 + air * 2)) * r);
  const h = w / r;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || w < 20) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const [W, H] = [Math.round(w * dpr), Math.round(h * dpr)];
    const top = Math.round(H * air);
    el.width = W;
    el.height = H + top * 2;
    const flat = document.createElement("canvas");
    flat.width = W;
    flat.height = H;
    const still = document.documentElement.hasAttribute("data-still") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let blow = 1;
    let clock = 1.4;
    let last = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, el.height);
      const high = top * 0.62 * blow;
      for (let x = 0; x < W; x += 2) ctx.drawImage(flat, x, 0, 2, H, x, top + swing(x / W, clock) * high, 2, H);
      ctx.globalCompositeOperation = "source-atop";
      for (let x = 0; x < W; x += 2) {
        const p = x / W;
        const lean = (swing(p + 0.02, clock) - swing(p, clock)) * 6.4;
        const fold = Math.max(-1, Math.min(1, lean)) * Math.min(1, 0.35 + p) * Math.min(1.25, blow);
        ctx.fillStyle = FOLDS[Math.max(0, Math.min(DEEP * 2, Math.round(fold * DEEP) + DEEP))]!;
        ctx.fillRect(x, 0, 2, el.height);
      }
      ctx.globalCompositeOperation = "source-over";
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 30) return; // thirty a second is plenty for cloth
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      blow += ((wind.current ? 1.55 : 1) - blow) * Math.min(1, dt * 5);
      clock += dt * (0.55 + blow * 0.45);
      draw();
    };

    let gone = false;
    const img = new Image();
    img.src = flagSrc(code);
    img
      .decode()
      .then(() => {
        if (gone || !img.naturalWidth) return;
        flat.getContext("2d")!.drawImage(img, 0, 0, W, H);
        draw();
        setDrawn(true);
        if (!still) raf = requestAnimationFrame(frame);
      })
      .catch(() => {});
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
    };
  }, [code, w, h]);

  return (
    <div ref={box} className={s.wind}>
      <canvas ref={canvas} className={s.cloth} style={{ width: w, height: h * (1 + air * 2) }} role="img" aria-label={label} data-testid={testId} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!drawn && <img src={flagSrc(code)} alt="" className={s.lying} style={{ width: w, height: h, top: h * air }} />}
    </div>
  );
}
