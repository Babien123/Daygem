"use client";

import { useLayoutEffect, useRef } from "react";
import type { CategoryId } from "@/platform/types";
import s from "./Fog.module.css";
import { playPaint } from "./palette";

/** The way out of a game: its colour draws back from the results, into the cover it came from. The other half of the dawn in Fog. */
export function Dusk({ game }: { game: { id: string; category: CategoryId } }) {
  const disc = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const { innerWidth: w, innerHeight: h } = window;
    const cover = document.querySelector('[data-testid="results"] img')?.getBoundingClientRect();
    const seen = cover && cover.width > 0 && cover.bottom < h;
    const x = seen ? cover.left + cover.width / 2 : w / 2;
    const y = seen ? cover.top + cover.height / 2 : h * 0.3;
    const el = disc.current!;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty("--reach", String(Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / 108));
  }, []);
  return <span ref={disc} className={s.dusk} style={playPaint(game.id, game.category)} onAnimationEnd={(e) => (e.currentTarget.style.display = "none")} aria-hidden />;
}
