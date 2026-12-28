"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { sfx } from "@/platform/sfx";
import { drain } from "./drain";
import { useReportScore } from "./live";
import { Lives } from "./ReactionFx";
import s from "./GameHud.module.css";

/** With more rounds than this the gems would be specks: a bar shows how far you are instead. */
const MAX_GEMS = 10;

/**
 * Shared in-game header: which round, a gem for each round that lights up as you play, the running score,
 * a draining timer and the prompt. It is one element, so a game can place it as a whole.
 */
export function GameHud({
  round,
  rounds,
  label = "Round",
  prompt,
  score,
  timer,
  lives,
  wins,
}: {
  round: number;
  /** Leave out for open-ended games (no fixed number of rounds). */
  rounds?: number;
  label?: string;
  prompt: ReactNode;
  score: number;
  /** key restarts the animation; null shows an empty bar, undefined no bar at all */
  timer?: { key: string; ms: number; tone?: "neutral" | "accent" } | null;
  /** Hearts beside the round counter, for games you play until they run out. */
  lives?: { left: number; total: number };
  /** Which rounds brought points, for games where this bar is mounted anew each round and can't remember by itself. */
  wins?: readonly boolean[];
}) {
  useReportScore(score);
  // Last three seconds of a timed round: the bar turns hot and ticks.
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

  // A round that brought points leaves a lit gem behind; one that didn't, a dull one.
  const [won, setWon] = useState<Record<number, boolean>>({});
  const start = useRef({ round, score });
  useEffect(() => {
    const from = start.current;
    if (score > from.score) setWon((w) => (w[from.round] ? w : { ...w, [from.round]: true }));
    if (round !== from.round) start.current = { round, score };
  }, [round, score]);

  const gems = rounds !== undefined && rounds > 1 && rounds <= MAX_GEMS;
  return (
    <div className={s.head} data-hud>
      <div className={s.cell}>
        <span className={s.label}>{label}</span>
        <span className={`num ${s.value}`} data-testid="round">
          {round}
          {rounds !== undefined && <span className={s.of}> / {rounds}</span>}
        </span>
      </div>
      {lives && (
        <div className={s.hearts} role="img" aria-label={`${lives.left} ${lives.left === 1 ? "life" : "lives"} left`}>
          <Lives left={lives.left} total={lives.total} />
        </div>
      )}
      <div className={s.path} aria-hidden>
        {gems &&
          Array.from({ length: rounds }, (_, i) => {
            const n = i + 1;
            return <i key={n} className={s.gem} data-state={(wins?.[i] ?? won[n]) ? "won" : n < round ? "lost" : n === round ? "now" : undefined} />;
          })}
        {!gems && rounds !== undefined && rounds > 1 && (
          <span className={s.way}>
            <span style={{ transform: `scaleX(${Math.min(1, round / rounds)})` }} />
          </span>
        )}
      </div>
      <div className={`${s.cell} ${s.right}`}>
        <span className={s.label}>Score</span>
        <span className={s.scoreWrap}>
          <span key={bump} className={`num ${s.value} ${bump ? s.bump : ""}`} data-testid="running-score">
            {score.toLocaleString("en-US")}
          </span>
          {bump > 0 && (
            <span key={`d${bump}`} className={s.delta} aria-hidden>
              +{delta.toLocaleString("en-US")}
            </span>
          )}
        </span>
      </div>
      {timer !== undefined && (
        <div className={s.timer} aria-hidden data-on={!!timer || undefined} data-urgent={(timer && urgent) || undefined}>
          {timer && <span key={timer.key} className={s.fill} data-tone={timer.tone ?? "neutral"} style={drain(timer.ms)} />}
        </div>
      )}
      <div className={s.prompt}>
        <div>{prompt}</div>
      </div>
    </div>
  );
}

/**
 * When a round's result left the page scrolled down, bring the game's top (the HUD)
 * back into view so the next round starts fully on screen.
 */
export function scrollGameIntoView(el: HTMLElement | null) {
  if (!el) return;
  const top = el.getBoundingClientRect().top;
  if (top < 4) window.scrollTo({ top: Math.max(0, window.scrollY + top - 68), behavior: "smooth" });
}

/**
 * Callback ref for a round's "Next" button: focuses it for keyboard players without
 * scrolling the page (plain autoFocus scrolled the button into view on phones,
 * pushing the HUD and the result off the top of the screen).
 */
export function focusNoScroll(el: HTMLElement | null) {
  el?.focus({ preventScroll: true });
}
