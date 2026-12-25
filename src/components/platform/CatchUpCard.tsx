"use client";

import Link from "next/link";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { catchUpGames, catchUpHref } from "@/platform/catch-up";
import type { Rescue } from "@/platform/streak";
import { dateKeyForPuzzle } from "@/platform/theme";
import s from "./CatchUpCard.module.css";

/** On a game's start screen while it can catch up yesterday: what it saves, and the day's other games. */
export function CatchUpCard({ rescue, gameId }: { rescue: Rescue; gameId: string }) {
  const day = new Date(`${dateKeyForPuzzle(rescue.puzzle)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });
  const others = catchUpGames(rescue.puzzle).filter((g) => g.id !== gameId);
  return (
    <div className={s.card} data-testid="catchup-card">
      <StreakFlame streak={rescue.after} size={34} risk={rescue.kind === "lost"} />
      <div>
        <b className={s.title}>{rescue.kind === "lost" ? `Save your ${rescue.streak}-day streak` : `Play ${day}, get your freeze back`}</b>
        <p>
          You missed {day}. Finish this game and the day counts: <b className="num">{rescue.after}</b> days in a row. You can do this once a week.
        </p>
        {others.length > 0 && (
          <p className={s.others}>
            Rather play{" "}
            {others.map((g, i) => (
              <span key={g.id}>
                {i > 0 && " or "}
                <Link href={catchUpHref(g.id, rescue.puzzle)} replace>
                  {g.title}
                </Link>
              </span>
            ))}
            ?
          </p>
        )}
      </div>
    </div>
  );
}
