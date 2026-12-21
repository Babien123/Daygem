"use client";

import { PointsLine } from "./PointsLine";
import type { ObsAnswer } from "./observation-rounds";
import s from "./observation-rounds.module.css";

/** Footer under an observation board: the points line after a round, otherwise a hint. */
export function ObsFooter({ last, hint, timeoutText = "Out of time · combo lost", missText = "+0 · combo lost" }: { last?: ObsAnswer; hint: string; timeoutText?: string; missText?: string }) {
  return (
    <div className={s.footer} aria-live="polite">
      {last ? (
        <PointsLine points={last.points} parts={[`${last.base}`, `${last.bonus} speed`]} multiplier={last.multiplier} missText={last.pick === -1 ? timeoutText : missText} />
      ) : (
        <span className={s.hint}>{hint}</span>
      )}
    </div>
  );
}

export const obsStyles = s;
