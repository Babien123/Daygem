"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { gameById } from "@/games/registry";
import { usePlayer } from "@/platform/hooks";
import { NAME_NOT_ALLOWED, setName } from "@/platform/player";
import { gamesForPuzzle } from "@/platform/schedule";
import { type BoardData, type BoardKind, type BoardRow, fetchBoard, syncName } from "@/platform/server-sync";
import { MIN_CROWD, ordinal, topPercent } from "@/platform/rank";
import s from "./LeaderboardPreview.module.css";

type Tab = "daily" | "games" | "weekly";

/**
 * The real leaderboards (stage 2): everyone who played the same puzzle, from the server.
 * Only results the server saw being played count; practice, imported and flagged ones never do.
 */
export function LiveBoard({ board, puzzle, game }: { board: Tab; puzzle: number; game?: string }) {
  const player = usePlayer();
  const [day, setDay] = useState<0 | 1>(0);
  const target = puzzle - day;
  const setGames = gamesForPuzzle(target);
  const [picked, setPicked] = useState<string | null>(game ?? null);
  const gameId = board === "games" ? (picked && setGames.includes(picked) ? picked : setGames[0]) : undefined;
  const kind: BoardKind = board === "games" ? "game" : board;
  const [data, setData] = useState<BoardData | null | "loading">("loading");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    setData("loading");
    void (async () => {
      await syncName(player.name);
      const d = await fetchBoard(kind, target, gameId);
      if (live) setData(d);
    })();
    return () => {
      live = false;
    };
  }, [kind, target, gameId, player.name, reload]);

  return (
    <div className={s.wrap} data-testid="live-board">
      <div className={s.controls}>
        {board !== "weekly" && (
          <div className={s.segment} role="group" aria-label="Day">
            {(["Today", "Yesterday"] as const).map((label, i) => (
              <button key={label} type="button" className={s.seg} aria-pressed={day === i} onClick={() => setDay(i as 0 | 1)} disabled={puzzle - i < 1}>
                {label}
              </button>
            ))}
          </div>
        )}
        {board === "games" && (
          <div className={s.gamePicks} role="group" aria-label="Game">
            {setGames.map((id) => (
              <button key={id} type="button" className={s.seg} aria-pressed={id === gameId} onClick={() => setPicked(id)}>
                {gameById(id)?.title ?? id}
              </button>
            ))}
          </div>
        )}
      </div>

      {data === "loading" ? (
        <div className={`skeleton ${s.sk}`} />
      ) : data === null ? (
        <div className={s.notice}>
          <strong>The leaderboards can&apos;t be reached right now.</strong> Your results are safe on this device.{" "}
          <button type="button" className={s.linkBtn} onClick={() => setReload((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : (
        <Table data={data} />
      )}

      {data && data !== "loading" && !data.me && day === 0 && board !== "weekly" && (
        <div className={s.cta}>
          <span>{board === "games" ? `Play ${gameById(gameId ?? "")?.title ?? "this game"} in today's Daily Set to get on this board.` : "Play today's Daily Set to get on the board."}</span>
          <Button href="/daily" variant="accent" size="sm">
            Play the Daily Set
          </Button>
        </div>
      )}

      {!player.name && <NameForm />}

      <p className={s.how}>
        {board === "games"
          ? "Everyone played the same puzzle. Only the first counted try of the day is ranked; practice runs never are."
          : board === "daily"
            ? "Each game gives up to 1000 points for how many players you beat: beat everyone and you get 1000, finish last and you get 0. Scores from different games can't be compared, so this keeps it fair."
            : "Your five best Daily Set totals from Monday to today."}
      </p>
    </div>
  );
}

function Table({ data }: { data: BoardData }) {
  const unit = data.board === "weekly" ? "days" : data.board === "daily" ? `of ${data.games.length} games` : null;
  const row = (r: BoardRow) => (
    <div key={`${r.rank}-${r.name}-${r.you ? 1 : 0}`} className={`${s.row} ${r.you ? s.you : ""}`} role="row" data-rank={r.rank <= 3 ? r.rank : undefined} data-testid={r.you ? "board-you" : undefined}>
      <span className="num" role="cell">
        {r.rank}
      </span>
      <span role="cell" className={s.player}>
        <Avatar name={r.name} kind={r.you ? "you" : "rival"} size={24} />
        <span className={s.name}>{r.name}</span>
        {r.you && <span className={s.youTag}>You</span>}
        {unit && r.games !== undefined && (
          <span className={`${s.sub} ${s.subWide}`}>
            {data.board === "weekly" ? `${r.games} ${r.games === 1 ? "day" : "days"}` : `${r.games} ${unit}`}
          </span>
        )}
      </span>
      <span className={`${s.right} num`} role="cell">
        {r.score.toLocaleString("en-US")}
      </span>
    </div>
  );
  const meShown = data.me && (data.top.some((r) => r.you) || data.around.some((r) => r.you));
  const pct = data.me && data.players >= MIN_CROWD ? topPercent(data.me.rank, data.players) : null;
  return (
    <>
      {/* Phones lead with your place in words, like the results screen. */}
      {data.me && (
        <div className={s.hero} data-tier={data.me.rank === 1 ? "gold" : undefined} data-testid="board-place">
          <span className={s.heroLabel}>{data.board === "weekly" ? "Your place this week" : data.board === "game" ? "Your place in this game" : "Your place today"}</span>
          <b className={s.heroPlace}>{ordinal(data.me.rank)} place</b>
          <span className={s.heroSub}>
            out of <strong className="num">{data.players.toLocaleString("en-US")}</strong> {data.players === 1 ? "player" : "players"}
            {pct !== null && pct <= 50 && <em className="num">Top {pct}%</em>}
          </span>
        </div>
      )}
      <div className={s.summary} data-testid="board-summary">
        <span>
          <strong className="num">{data.players}</strong> {data.players === 1 ? "player" : "players"}
        </span>
        {data.average !== null && (
          <span>
            Average <strong className="num">{data.average.toLocaleString("en-US")}</strong>
          </span>
        )}
        {data.me && (
          <span>
            You: <strong className="num">#{data.me.rank}</strong>
            {data.players > 1 && ` · top ${Math.max(1, Math.round((100 * data.me.rank) / data.players))}%`}
          </span>
        )}
      </div>
      <div className={s.table} role="table">
        <div className={`${s.row} ${s.headRow}`} role="row">
          <span role="columnheader">Rank</span>
          <span role="columnheader">Player</span>
          <span role="columnheader" className={s.right}>
            {data.board === "game" ? "Score" : "Points"}
          </span>
        </div>
        {data.top.length === 0 && (
          <div className={`${s.row} ${s.empty}`} role="row">
            <span role="cell" />
            <span role="cell">No one has finished this yet. Be the first.</span>
            <span role="cell" />
          </div>
        )}
        {data.top.map(row)}
        {data.around.length > 0 && (
          <div className={`${s.row} ${s.gap}`} role="presentation" aria-hidden>
            <span>⋯</span>
          </div>
        )}
        {data.around.map(row)}
        {data.me && !meShown && row(data.me)}
      </div>
    </>
  );
}

function NameForm() {
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className={s.nameForm}
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) setErr(setName(draft) ? null : NAME_NOT_ALLOWED);
      }}
    >
      <label htmlFor="board-name">Other players see you as a random &ldquo;Player&rdquo; name. Pick your own:</label>
      <div className={s.nameRow}>
        <input id="board-name" className={s.input} value={draft} maxLength={18} placeholder="Your name" onChange={(e) => setDraft(e.target.value)} data-testid="board-name" />
        <Button type="submit" variant="secondary" size="sm">
          Save
        </Button>
      </div>
      {err && <span className={s.err}>{err}</span>}
      <span className={s.small}>
        You can change it any time on your <Link href="/profile">profile</Link>.
      </span>
    </form>
  );
}
