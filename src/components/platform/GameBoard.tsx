"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CIcon } from "@/components/console/icons";
import { boardGoal } from "@/platform/board-goal";
import { type BoardRange, RANGES } from "@/platform/board-range";
import { usePlayer } from "@/platform/hooks";
import { type BoardData, fetchGameBoard, SERVER_SYNC, syncName } from "@/platform/server-sync";
import { BoardTable } from "./BoardTable";
import { Unreachable } from "./LiveBoard";
import s from "./LeaderboardPreview.module.css";

/** Today / Week / Month / All time, the same control wherever a game's board shows. */
export function RangeTabs({ value, onChange, busy = false }: { /** Null while the board decides which one to open on. */ value: BoardRange | null; onChange: (r: BoardRange) => void; busy?: boolean }) {
  return (
    <div className={`${s.segment} ${s.ranges}`} role="group" aria-label="Leaderboard period" aria-busy={busy || undefined} data-testid="range-tabs">
      {RANGES.map((r) => (
        <button key={r.id} type="button" className={s.seg} aria-pressed={r.id === value} onClick={() => onChange(r.id)}>
          {r.label}
        </button>
      ))}
    </div>
  );
}

/** One game's leaderboard: everyone's best run today, this week, this month or ever. Nothing without a server. */
export function GameBoard({ gameId, puzzle, variant = "", compact = false, onData }: { gameId: string; puzzle: number; variant?: string; /** The short one on a game's start screen. */ compact?: boolean; /** Hears every board as it loads (null when it can't be reached). Must be stable. */ onData?: (d: BoardData | null) => void }) {
  const player = usePlayer();
  // Null until you pick a tab: the server opens on today, or on all time while few have played today.
  const [picked, setPicked] = useState<BoardRange | null>(null);
  const [data, setData] = useState<BoardData | null | "loading">("loading");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!SERVER_SYNC) return;
    let live = true;
    void (async () => {
      await syncName(player.name);
      const d = await fetchGameBoard({ gameId, puzzle, range: picked ?? "auto", variant });
      if (!live) return;
      setData(d);
      onData?.(d);
    })();
    return () => {
      live = false;
    };
  }, [gameId, puzzle, picked, variant, player.name, reload, onData]);
  if (!SERVER_SYNC) return null;

  // The last board stays, dimmed, while the next one loads, so the page doesn't jump.
  const stale = data && data !== "loading" && (data.gameId !== gameId || (picked && data.range !== picked) || data.variant !== variant);
  const goal = compact && data && data !== "loading" ? boardGoal(data) : null;
  const body = data === "loading" ? <div className={`skeleton ${compact ? s.skSmall : s.sk}`} /> : data === null ? <Unreachable onRetry={() => setReload((n) => n + 1)} /> : <BoardTable data={data} compact={compact} />;
  return (
    <section className={`${s.wrap} ${compact ? s.compact : ""}`} aria-label="Leaderboard" data-testid="game-board">
      {compact && (
        <div className={s.compactHead}>
          <h2 className="eyebrow">Leaderboard</h2>
          <Link href={`/leaderboards?board=games&game=${gameId}${variant ? `&variant=${encodeURIComponent(variant)}` : ""}`}>See all</Link>
        </div>
      )}
      {goal && (
        <div className={s.goal} data-lead={goal.lead || undefined} data-testid="board-goal-wide">
          <span className={s.goalCup} aria-hidden>
            <CIcon name="trophy" size={19} />
          </span>
          <span className={s.goalText}>{goal.line}</span>
          {goal.tag && <span className={s.goalTag}>{goal.tag}</span>}
        </div>
      )}
      <div className={s.controls}>
        <RangeTabs value={picked ?? (data && data !== "loading" ? (data.range ?? "day") : null)} onChange={setPicked} busy={!!stale} />
      </div>
      <div className={s.boardBody} data-empty={(goal && data && data !== "loading" && data.top.length === 0) || undefined} data-stale={stale || undefined}>
        {body}
      </div>
    </section>
  );
}
