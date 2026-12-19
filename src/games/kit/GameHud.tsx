"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { sfx } from "@/platform/sfx";
import { useReportScore } from "./live";
import s from "./GameHud.module.css";

/** Shared in-game header: round counter, prompt, running score and a draining timer. */
export function GameHud({
  round,
  rounds,
  label = "Round",
  prompt,
  score,
  timer,
}: {
  round: number;
  /** Leave out for open-ended games (no fixed number of rounds). */
  rounds?: number;
  label?: string;
  prompt: ReactNode;
  score: number;
  /** key restarts the animation; null shows an empty bar */
  timer: { key: string; ms: number; tone?: "neutral" | "accent" } | null;
}) {
  useReportScore(score);
  // Last three seconds of a timed round: the bar turns warm and ticks.
  const [urgent, setUrgent] = useState(false);
  const timerKey = timer?.key;
  const timerMs = timer?.ms ?? 0;
  useEffect(() => {
    setUrgent(false);
    if (!timerKey || timerMs < 4000) return;
    const ids = [3, 2, 1].map((left) =>
      window.setTimeout(() => {
        if (left === 3) setUrgent(true);
        sfx.tick(left === 1);
      }, timerMs - left * 1000),
    );
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [timerKey, timerMs]);

  // The score pops whenever it goes up.
  const prev = useRef(score);
  const [bump, setBump] = useState(0);
  const [delta, setDelta] = useState(0);
  useEffect(() => {
    if (score > prev.current) {
      setDelta(score - prev.current);
      setBump((b) => b + 1);
    }
    prev.current = score;
  }, [score]);

  return (
    <>
      <div className={s.hud}>
        <div className={s.item}>
          <span className="eyebrow">{label}</span>
          <span className="num" data-testid="round">
            {round}
            {rounds !== undefined && <span className={s.dim}> / {rounds}</span>}
          </span>
        </div>
        <div className={s.prompt}>{prompt}</div>
        <div className={`${s.item} ${s.right}`}>
          <span className="eyebrow">Score</span>
          <span className={s.scoreWrap}>
            <span key={bump} className={`num ${bump ? s.bump : ""}`} data-testid="running-score">
              {score.toLocaleString("en-US")}
            </span>
            {bump > 0 && (
              <span key={`d${bump}`} className={s.delta} aria-hidden>
                +{delta.toLocaleString("en-US")}
              </span>
            )}
          </span>
        </div>
      </div>
      <div className={s.timer} aria-hidden data-urgent={(timer && urgent) || undefined}>
        {timer && <span key={timer.key} className={s.fill} data-tone={timer.tone ?? "neutral"} style={{ animationDuration: `${timer.ms}ms` }} />}
      </div>
    </>
  );
}

/**
 * When a round's result left the page scrolled down, bring the game's top (the HUD)
 * back below the sticky header so the next round starts fully in view.
 */
export function scrollGameIntoView(el: HTMLElement | null) {
  if (!el) return;
  const header = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 60;
  const top = el.getBoundingClientRect().top;
  if (top < header + 4) window.scrollTo({ top: window.scrollY + top - header - 12, behavior: "smooth" });
}

/**
 * Callback ref for a round's "Next" button: focuses it for keyboard players without
 * scrolling the page (plain autoFocus scrolled the button into view on phones,
 * pushing the HUD and the result off the top of the screen).
 */
export function focusNoScroll(el: HTMLElement | null) {
  el?.focus({ preventScroll: true });
}
