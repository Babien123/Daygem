"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { usePlayer } from "@/platform/hooks";
import { type BoardData, fetchBoard, syncName } from "@/platform/server-sync";
import { BoardTable } from "./BoardTable";
import { NameForm } from "./NameForm";
import s from "./LeaderboardPreview.module.css";

/**
 * The Daily Set and weekly boards, from the server. Each player's best counted run per game and day
 * is what they're ranked on. One game's own boards are in GameBoard.
 */
export function LiveBoard({ board, puzzle }: { board: "daily" | "weekly"; puzzle: number }) {
  const player = usePlayer();
  const [day, setDay] = useState<0 | 1>(0);
  const target = puzzle - day;
  const [data, setData] = useState<BoardData | null | "loading">("loading");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    setData("loading");
    void (async () => {
      await syncName(player.name);
      const d = await fetchBoard(board, target);
      if (live) setData(d);
    })();
    return () => {
      live = false;
    };
  }, [board, target, player.name, reload]);

  return (
    <div className={`${s.wrap} ${s.board}`} data-testid="live-board">
      {board === "daily" && (
        <div className={s.controls}>
          <div className={s.segment} role="group" aria-label="Day">
            {(["Today", "Yesterday"] as const).map((label, i) => (
              <button key={label} type="button" className={s.seg} aria-pressed={day === i} onClick={() => setDay(i as 0 | 1)} disabled={puzzle - i < 1}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {data === "loading" ? <div className={`skeleton ${s.sk}`} /> : data === null ? <Unreachable onRetry={() => setReload((n) => n + 1)} /> : <BoardTable data={data} />}

      {data && data !== "loading" && !data.me && day === 0 && board === "daily" && (
        <div className={s.cta}>
          <span>Play today&apos;s Daily Set to get on the board.</span>
          <Button href="/daily" variant="accent" size="sm">
            Play the Daily Set
          </Button>
        </div>
      )}

      <NameForm />

      <p className={s.how}>
        {board === "daily"
          ? "Each game gives up to 1000 points for how many players you beat with your best run of the day: beat everyone and you get 1000, finish last and you get 0. Scores from different games can't be compared, so this keeps it fair."
          : "Your five best Daily Set totals from Monday to today."}
      </p>
    </div>
  );
}

export function Unreachable({ onRetry }: { onRetry: () => void }) {
  return (
    <div className={s.notice}>
      <strong>The leaderboards can&apos;t be reached right now.</strong> Your results are safe on this device.{" "}
      <button type="button" className={s.linkBtn} onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
