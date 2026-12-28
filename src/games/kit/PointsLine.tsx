"use client";

import { type ReactNode, useEffect } from "react";
import { comboLevel, sfx } from "@/platform/sfx";
import s from "./PointsLine.module.css";

/**
 * "+691  ·  320 accuracy + 241 speed × 1.2 combo" line shown after each answer.
 * It also plays the round's outcome sound when it appears: a rising chime that climbs with the
 * combo, or a soft low tone for a miss. Pass `silent` when the game plays its own outcome sound.
 */
export function PointsLine({ points, parts, multiplier, missText, silent }: { points: number; parts: string[]; multiplier: number; missText?: string; silent?: boolean }) {
  const sig = `${points}|${parts.join("|")}|${multiplier}|${missText ?? ""}`;
  useEffect(() => {
    if (silent) return;
    if (points > 0) sfx.correct(comboLevel(multiplier));
    else sfx.wrong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, silent]);
  if (points <= 0) return <span className={s.miss}>{missText ?? "+0"}</span>;
  return (
    <span className={s.wrap} key={sig}>
      <span className={s.gain}>+{points.toLocaleString("en-US")}</span>
      <span className={s.parts}>
        {parts.join(" + ")}
        {multiplier > 1 && <b className={s.combo}>×{multiplier.toFixed(1)} combo</b>}
      </span>
    </span>
  );
}

/** What a miss says, in place of a PointsLine: "Wrong · it's Italy". It sounds like one too, unless `silent`. */
export function Miss({ children, silent, testId }: { children: ReactNode; silent?: boolean; testId?: string }) {
  return (
    <span className={s.miss} data-testid={testId}>
      {!silent && <MissSound />}
      {children}
    </span>
  );
}

/** Drop inside a custom miss message (one that isn't a PointsLine or a Miss) so the miss still sounds like one. */
export function MissSound() {
  useEffect(() => {
    sfx.wrong();
  }, []);
  return null;
}
