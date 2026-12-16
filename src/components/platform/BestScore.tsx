"use client";

import { useHydrated, useResults } from "@/platform/hooks";
import { bestScore } from "@/platform/results-store";
import s from "./GameCard.module.css";

/** "Best 1,240" on a game card, from this device's results. */
export function BestScore({ gameId }: { gameId: string }) {
  const hydrated = useHydrated();
  const results = useResults();
  if (!hydrated) return <span className={s.best} aria-hidden />;
  const best = bestScore(results.filter((r) => r.mode !== "ghost"), gameId);
  const plays = results.filter((r) => r.gameId === gameId).length;
  return best === null ? (
    <span className={s.best} data-empty data-testid={`best-${gameId}`}>
      Not played yet
    </span>
  ) : (
    <span className={s.best} data-testid={`best-${gameId}`} title={`${plays} ${plays === 1 ? "play" : "plays"} on this device`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
      </svg>
      Best <b className="num">{best.toLocaleString("en-US")}</b>
    </span>
  );
}
