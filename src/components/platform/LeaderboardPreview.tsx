"use client";

import { LIVE_GAMES } from "@/games/registry";
import { useResults, useToday } from "@/platform/hooks";
import { bestScore } from "@/platform/results-store";
import s from "./LeaderboardPreview.module.css";

type Board = "daily" | "games" | "weekly";

/**
 * Stage 1: shows the board's real layout with the player's own local row only.
 * Stage 3 swaps the data source for the API; the layout stays.
 */
export function LeaderboardPreview({ board }: { board: Board }) {
  const today = useToday();
  const results = useResults();
  if (!today) return <div className={`skeleton ${s.sk}`} />;

  const dailyTotal = (p: number) => results.filter((r) => r.mode === "daily" && r.puzzle === p).reduce((a, r) => a + r.score, 0);
  const weekday = (new Date(`${today.dateKey}T12:00:00`).getDay() + 6) % 7; // Monday = 0
  const weekTotals = Array.from({ length: weekday + 1 }, (_, i) => dailyTotal(today.puzzle - i))
    .sort((a, b) => b - a)
    .slice(0, 5);

  const rows: { label: string; score: number | null; sub?: string }[] =
    board === "daily"
      ? [{ label: "You", sub: `No. ${today.puzzle}`, score: dailyTotal(today.puzzle) || null }]
      : board === "weekly"
        ? [{ label: "You", sub: "Best 5 days", score: weekTotals.reduce((a, b) => a + b, 0) || null }]
        : LIVE_GAMES.map((g) => ({ label: g.title, sub: "Your best", score: bestScore(results, g.id) }));

  return (
    <div className={s.wrap}>
      <div className={s.table} role="table">
        <div className={`${s.row} ${s.headRow}`} role="row">
          <span role="columnheader">Rank</span>
          <span role="columnheader">{board === "games" ? "Game" : "Player"}</span>
          <span role="columnheader" className={s.right}>
            Score
          </span>
        </div>
        {rows.map((r) => (
          <div key={r.label} className={`${s.row} ${s.you}`} role="row">
            <span className="num" role="cell">
              –
            </span>
            <span role="cell" className={s.player}>
              <span className={s.avatar} aria-hidden />
              {r.label}
              {r.sub && <span className={s.sub}>{r.sub}</span>}
            </span>
            <span className={`${s.right} num`} role="cell">
              {r.score ?? "–"}
            </span>
          </div>
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={`${s.row} ${s.ghost}`} role="presentation" aria-hidden>
            <span />
            <span className={s.ghostBar} style={{ width: `${70 - i * 9}%` }} />
            <span />
          </div>
        ))}
      </div>
      <div className={s.notice}>
        <strong>Global rankings open when accounts launch.</strong> You will see your rank, the average, and how you compare with everyone who
        played the same puzzle.
      </div>
    </div>
  );
}
