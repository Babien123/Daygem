import type { ReactNode } from "react";
import { ComboMeter } from "@/games/kit/Juice";
import type { ObsAnswer } from "@/games/kit/observation-rounds";
import { PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import s from "./beside.module.css";

/**
 * What lies beside an observation board, or under it on a phone: anything the game wants to show (what to look for),
 * then a line of help that gives way to what the round gave, and the streak if the game has one. Its height stays the same all the time,
 * so the board never changes size. With `alone` nothing but these words stands beside the board, and on a computer they are larger.
 */
export function Beside({ children, hint, result, streak, alone }: { children?: ReactNode; hint: ReactNode; result?: ReactNode; streak?: number; alone?: boolean }) {
  return (
    <div className={`${s.side} ${alone ? s.large : s.roomy}`}>
      {children}
      <div className={s.line} aria-live="polite">
        {result || <p className={`${k.hint} ${s.hint}`}>{hint}</p>}
      </div>
      {streak !== undefined && <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />}
    </div>
  );
}

/** The points of a round played with useObsRounds, or why it gave none. */
export function ObsResult({ last, timeout = "Out of time · combo lost", miss = "+0 · combo lost" }: { last: ObsAnswer; timeout?: string; miss?: string }) {
  return <PointsLine points={last.points} parts={[`${last.base}`, `${last.bonus} speed`]} multiplier={last.multiplier} missText={last.pick === -1 ? timeout : miss} />;
}
