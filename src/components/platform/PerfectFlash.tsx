"use client";

import type { CSSProperties } from "react";
import s from "./PerfectFlash.module.css";

/**
 * "Perfect round!" — shown over the game for a moment when a run had no misses at all,
 * just before the results. The game decides what perfect means and passes `perfect: true` to onFinish.
 */
export function PerfectFlash() {
  return (
    <div className={s.layer} role="status" data-testid="perfect-flash">
      <span className={s.glow} aria-hidden />
      <div className={s.card}>
        <span className={s.rays} aria-hidden />
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className={s.spark}
            aria-hidden
            style={
              {
                "--a": `${(360 / 14) * i + ((i * 37) % 17) - 8}deg`,
                "--d": `${110 + ((i * 29) % 5) * 18}px`,
                "--dl": `${120 + ((i * 13) % 4) * 40}ms`,
              } as CSSProperties
            }
          />
        ))}
        <svg
          className={s.gem}
          width="44"
          height="44"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path
            d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"
            fill="currentColor"
          />
        </svg>
        <span className={s.title}>Perfect round!</span>
        <span className={s.sub}>Not a single miss</span>
      </div>
    </div>
  );
}
