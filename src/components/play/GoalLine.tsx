"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { climb, type Rung, START } from "@/platform/live-goal";
import { ordinal } from "@/platform/rank";
import s from "./GoalLine.module.css";

/** How long a place you took stays up. "New best!" (PbFlash, 2.2 s) lands on the same spot, and this outlasts it. */
const TAKEN_MS = 3200;

/**
 * The next place on the leaderboard, in the game's top bar: "120 to pass Oskar" (or "120 to 3rd place"), and gold the moment you take it.
 * It borrows the room of the game's name on phones, so no game gets smaller and nothing covers the board.
 * Only there when the place is within reach (live-goal.ts).
 */
export function GoalLine({ rungs, live }: { rungs: readonly Rung[]; live: number }) {
  const [now, setNow] = useState(START);
  // The best place taken so far, and the one being celebrated. Set together with the score, so the next goal never shows in between.
  const [best, setBest] = useState(0);
  const [cheer, setCheer] = useState<Rung | null>(null);
  if (now.score !== live) {
    const next = climb(now, rungs, live);
    setNow(next);
    if (next.taken && next.taken.score > best) {
      setBest(next.taken.score);
      setCheer(next.taken);
    }
  }
  const { goal, taken } = now;
  useEffect(() => {
    if (!cheer) return;
    const id = window.setTimeout(() => setCheer(null), TAKEN_MS);
    return () => window.clearTimeout(id);
  }, [cheer]);

  if (cheer && taken) {
    return (
      <div className={s.line} data-goal-line role="status" data-testid="goal-taken">
        <span key={cheer.score} className={`${s.pill} ${s.taken}`}>
          {ordinal(cheer.rank)} place!
        </span>
      </div>
    );
  }
  if (!goal) return null;
  const left = goal.score - live;
  const place = `${ordinal(goal.rank)} place`;
  return (
    <div className={s.line} data-goal-line data-testid="goal-line">
      <span key={goal.score} className={s.pill} data-goal-pill>
        <span className={s.way} style={{ transform: `scaleX(${Math.max(0, Math.min(1, 1 - left / (goal.score - goal.from)))})` }} aria-hidden />
        <Up />
        <span className={s.words}>
          <b className="num">{left.toLocaleString("en-US")}</b> to {goal.name ? <Rival key={goal.score} name={goal.name} place={place} /> : place}
        </span>
      </span>
    </div>
  );
}

/** Who to pass. A name too long for the bar gives way to the place: half a name tells you nothing. */
function Rival({ name, place }: { name: string; place: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const pill = ref.current?.closest<HTMLElement>("[data-goal-pill]");
    if (pill && pill.offsetWidth > pill.parentElement!.clientWidth) setFits(false);
  }, []);
  if (!fits) return place;
  return (
    <span ref={ref}>
      pass <bdi>{name}</bdi>
    </span>
  );
}

function Up() {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} className={s.up} aria-hidden>
      <path d="M3 9.5 8 4.5l5 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
