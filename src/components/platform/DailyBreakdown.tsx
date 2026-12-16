"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { sharePattern } from "@/platform/share";
import { useDaily } from "@/platform/useDaily";
import s from "./DailyBreakdown.module.css";

export function DailyBreakdown() {
  const daily = useDaily();
  if (!daily) return <div className={`skeleton ${s.sk}`} />;
  return (
    <div className={s.table} role="table" aria-label="Today's results">
      {daily.slots.map((slot) => (
        <div key={slot.index} id={`slot-${slot.index}`} className={s.row} role="row" data-state={slot.state}>
          <span className={`${s.idx} num`} role="cell">
            {String(slot.index + 1).padStart(2, "0")}
          </span>
          <span className={s.name} role="cell">
            {slot.game?.title ?? "Rotating challenge"}
          </span>
          <span className={s.pattern} role="cell">
            {slot.result && slot.game ? (
              <>
                <span aria-hidden>{sharePattern(slot.result.rounds)}</span>
                <Link href={`/play/${slot.game.id}?mode=practice`} className={s.again}>
                  Play again
                </Link>
              </>
            ) : null}
          </span>
          <span className={s.score} role="cell">
            {slot.result ? (
              <span className="num">{slot.result.score.toLocaleString("en-US")}</span>
            ) : slot.state === "open" ? (
              <Badge tone="accent">To play</Badge>
            ) : (
              <Badge tone="muted">Soon</Badge>
            )}
          </span>
        </div>
      ))}
      <div className={`${s.row} ${s.totalRow}`} role="row">
        <span role="cell" />
        <span className={s.name} role="cell">
          Daily total
        </span>
        <span role="cell" />
        <span className={`${s.score} num`} role="cell">
          {daily.total}
        </span>
      </div>
    </div>
  );
}
