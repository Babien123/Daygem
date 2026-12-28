"use client";

import type { CSSProperties, ReactNode } from "react";
import ratios from "./ratios.json";
import s from "./Flag.module.css";

const RATIO = ratios as Record<string, number>;
export const flagSrc = (code: string) => `/flags/${code}.svg`;
export const flagRatio = (code: string) => RATIO[code] ?? 1.5;

/** Start downloading flags before they are shown, so the next card appears at once. */
export function preloadFlags(codes: readonly string[]) {
  if (typeof window === "undefined") return;
  for (const c of codes) {
    const img = new Image();
    img.decoding = "async";
    img.src = flagSrc(c);
  }
}

/**
 * A flag as a glossy card with a thick edge, in its true proportions (Nepal, Switzerland and Qatar included), as large
 * as fits the box it is placed in. The box is the parent: give it a size; the flag is centred inside.
 */
export function Flag({ code, label, className, testId, children }: { code: string; label?: string; className?: string; testId?: string; /** Something pinned to the card, such as a tick. */ children?: ReactNode }) {
  return (
    <span className={`${s.fit} ${className ?? ""}`} style={{ "--r": flagRatio(code) } as CSSProperties}>
      <span className={s.plate}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.flag} src={flagSrc(code)} alt={label ?? "Flag"} draggable={false} data-testid={testId} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={s.gloss} aria-hidden>
          <path d="M0 0H44L20 100H0Z" fill="#fff" opacity="0.15" />
          <path d="M51 0H62L38 100H27Z" fill="#fff" opacity="0.1" />
        </svg>
        {children}
      </span>
    </span>
  );
}
