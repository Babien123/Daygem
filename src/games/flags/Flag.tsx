"use client";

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
 * A flag in its true proportions (Nepal, Switzerland and Qatar included), as large as fits the box
 * it is placed in. The box is the parent: give it a size; the flag is centred inside.
 */
export function Flag({ code, label, className, testId }: { code: string; label?: string; className?: string; testId?: string }) {
  const r = flagRatio(code);
  return (
    <span className={`${s.fit} ${className ?? ""}`} style={{ ["--r" as string]: r }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.flag} src={flagSrc(code)} alt={label ?? "Flag"} draggable={false} data-testid={testId} />
    </span>
  );
}
