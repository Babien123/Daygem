"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef } from "react";
import { type FxKind, onFx } from "@/platform/fx";
import { lastPress } from "@/platform/press";
import s from "./Fog.module.css";

/** How each kind of event lights the room: the colour of its bloom, how strong, how long. */
const BLOOM: Record<FxKind, { tone: string; peak: number; ms: number } | null> = {
  good: { tone: "good", peak: 0.85, ms: 1000 },
  win: { tone: "win", peak: 1, ms: 1500 },
  near: { tone: "near", peak: 0.6, ms: 800 },
  hit: { tone: "hit", peak: 0.5, ms: 460 },
  count: { tone: "hit", peak: 0.75, ms: 900 },
  bad: null,
  tick: null,
};

/** Where each speck of dust rises, how big it is and how long it takes. The delays are negative: some are up there from the start. */
const SPECKS = Array.from(
  { length: 14 },
  (_, i) => ({ "--x": `${(i * 37 + 5) % 100}%`, "--w": `${2.5 + ((i * 7) % 5) * 0.8}px`, "--t": `${15 + ((i * 5) % 9) * 1.7}s`, "--d": `${-((i * 11) % 23)}s`, "--sway": `${((i * 13) % 9) * 9 - 36}px` }) as CSSProperties,
);

/**
 * The room a game is played in: coloured light in the game's own hues that never stands still, and that
 * answers what you do. A right answer blooms, a miss flushes the edges red, a streak heats the whole room.
 *
 * Everything that moves is a transform or an opacity on a layer drawn once (see Fog.module.css). Events come from platform/fx.ts, sent by the sound effects.
 */
export function Fog() {
  const dawn = useRef<HTMLSpanElement>(null);
  const bloom = useRef<HTMLSpanElement>(null);
  const rim = useRef<HTMLSpanElement>(null);
  const heat = useRef<HTMLSpanElement>(null);
  // The first light grows out of the button that was pressed until it reaches the farthest corner.
  useLayoutEffect(() => {
    const { innerWidth: w, innerHeight: h } = window;
    const { x, y } = lastPress() ?? { x: w / 2, y: h * 0.6 };
    dawn.current!.style.cssText = `left: ${x}px; top: ${y}px; --reach: ${Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / 108}`;
  }, []);
  useEffect(() => {
    let last = 0;
    let warmth = 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const warm = (to: number) => {
      warmth = Math.max(0, Math.min(5, to));
      if (heat.current) heat.current.style.opacity = String(warmth * 0.17);
    };
    return onFx((kind, level) => {
      if (kind === "good") warm(Math.max(warmth + 1, level));
      if (kind === "bad") warm(0);
      if (calm.matches) return;
      if (kind === "bad" || kind === "tick") {
        const peak = kind === "bad" ? 0.95 : 0.4 + level * 0.25;
        // It comes in from the edges and leaves the same way. Fading it out would lay half a red over the room, and over green that is brown.
        rim.current?.animate(
          [
            { opacity: 0, transform: "scale(1.5)" },
            { opacity: peak, transform: "scale(1)", offset: 0.14 },
            { opacity: peak, transform: "scale(1)", offset: 0.3 },
            { opacity: peak, transform: "scale(2.3)" },
          ],
          { duration: kind === "bad" ? 760 : 620, easing: "ease-out" },
        );
        return;
      }
      const b = BLOOM[kind];
      const el = bloom.current;
      const now = performance.now();
      // Fast games land many hits a second; the light follows every one it has time for.
      if (!b || !el || (kind === "hit" && now - last < 120)) return;
      last = now;
      el.dataset.tone = b.tone;
      const size = 1 + Math.min(5, level) * 0.07;
      el.animate(
        [
          { opacity: 0, transform: `scale(${0.55 * size})` },
          { opacity: b.peak, transform: `scale(${0.95 * size})`, offset: 0.2 },
          { opacity: 0, transform: `scale(${1.3 * size})` },
        ],
        { duration: b.ms, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    });
  }, []);
  return (
    <>
      <span ref={dawn} className={s.dawn} aria-hidden />
      <div
        className={s.fog}
        aria-hidden
        onAnimationEnd={(e) => {
          // The room is lit: the first light behind it would only cost a layer from here on.
          if (e.target === e.currentTarget && dawn.current) dawn.current.style.display = "none";
        }}
      >
        <span className={s.cloudA} />
        <span className={s.cloudB} />
        <span ref={heat} className={s.heat} />
        <span ref={bloom} className={s.bloom} />
        <span ref={rim} className={s.rim} />
        {SPECKS.map((style, i) => (
          <span key={i} className={s.speck} style={style} />
        ))}
      </div>
    </>
  );
}
