"use client";

import type { CSSProperties } from "react";
import { GoldStar } from "./GoldStar";
import s from "./PerfectFlash.module.css";

/** Confetti in the four answer colours and gold. Uneven on purpose: angle, distance, size and start differ per piece. */
const CONFETTI = Array.from(
  { length: 24 },
  (_, i) =>
    ({
      "--a": `${(360 / 24) * i + ((i * 37) % 17) - 8}deg`,
      "--d": `${128 + ((i * 29) % 7) * 21}px`,
      "--dl": `${100 + ((i * 13) % 5) * 34}ms`,
      "--w": `${9 + ((i * 5) % 4) * 2}px`,
      "--c": i % 5 === 4 ? "#ffcb3a" : `var(--ans${(i % 5) + 1}-a)`,
    }) as CSSProperties,
);

/**
 * "Perfect round!" — shown over the game for a moment when a run had no misses at all,
 * just before the results. The game decides what perfect means and passes `perfect: true` to onFinish.
 */
export function PerfectFlash() {
  return (
    <div className={s.layer} role="status" data-testid="perfect-flash">
      <span className={s.light} aria-hidden />
      <span className={s.rays} aria-hidden />
      {CONFETTI.map((style, i) => (
        <span key={i} className={s.bit} style={style} aria-hidden />
      ))}
      <div className={s.card}>
        <GoldStar className={s.star} />
        <span className={s.title}>Perfect round!</span>
        <span className={s.sub}>Not a single miss</span>
      </div>
    </div>
  );
}
