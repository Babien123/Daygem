"use client";

import { shownRating } from "@/platform/popularity";
import { usePlayStats } from "@/platform/popularity-store";
import s from "./StarPill.module.css";

/** "★ 4.6" on a game card: players' average stars, once enough have rated the game. Nothing before that. */
export function StarPill({ gameId, className }: { gameId: string; className?: string }) {
  const { ratings } = usePlayStats();
  const r = ratings[gameId];
  const avg = shownRating(r);
  if (avg === null) return null;
  return (
    <span className={`${s.pill} ${className ?? ""}`} title={`${avg.toFixed(1)} out of 5 from ${r!.n} players`} data-testid="star-pill">
      <span aria-hidden>★</span>
      <span className="num">{avg.toFixed(1)}</span>
      <span className="sr-only"> out of 5 stars from {r!.n} players</span>
    </span>
  );
}
