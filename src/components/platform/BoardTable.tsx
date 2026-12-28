import { Avatar } from "@/components/ui/Avatar";
import { rangeInfo } from "@/platform/board-range";
import { MIN_CROWD, ordinal, topPercent } from "@/platform/rank";
import type { BoardData, BoardRow } from "@/platform/server-sync";
import s from "./LeaderboardPreview.module.css";

/** A board as a table: the top, then you with the players right around you. `compact` shows a shorter top. */
export function BoardTable({ data, compact = false }: { data: BoardData; compact?: boolean }) {
  const unit = data.board === "weekly" ? "days" : data.board === "daily" ? `of ${data.games.length} games` : null;
  const row = (r: BoardRow) => (
    <div key={`${r.rank}-${r.name}-${r.you ? 1 : 0}`} className={`${s.row} ${r.you ? s.you : ""}`} role="row" data-rank={r.rank <= 3 ? r.rank : undefined} data-testid={r.you ? "board-you" : undefined}>
      <span className="num" role="cell">
        {r.rank}
      </span>
      <span role="cell" className={s.player}>
        <Avatar name={r.name} kind={r.you ? "you" : "player"} size={24} />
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
  // The players right around you, unless the top already shows them.
  const top = compact ? data.top.slice(0, 5) : data.top;
  const inTop = top.some((r) => r.you);
  const around = inTop ? [] : (compact ? (data.near ?? []).filter((r) => data.me && Math.abs(r.rank - data.me.rank) <= 2) : (data.near ?? data.around)).filter((r) => r.rank > (top.at(-1)?.rank ?? 0) || r.you);
  const skipped = around.length > 0 && around[0]!.rank > (top.at(-1)?.rank ?? 0) + 1;
  const place = data.board === "game" ? rangeInfo(data.range ?? "day").place : data.board === "weekly" ? "this week" : "today";
  const meShown = data.me && (inTop || around.some((r) => r.you));
  const rows = top.length + around.length + (data.me && !meShown ? 1 : 0);
  const pct = data.me && data.players >= MIN_CROWD ? topPercent(data.me.rank, data.players) : null;
  return (
    <>
      {/* Phones lead with your place in words, like the results screen. */}
      {data.me && !compact && (
        <div className={`${s.hero} glint`} data-hue="blue" data-tier={data.me.rank === 1 ? "gold" : undefined} data-testid="board-place">
          <span className={s.heroLabel}>Your place {place}</span>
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
            {data.players > 1 && ` · top ${topPercent(data.me.rank, data.players)}%`}
          </span>
        )}
      </div>
      <div className={s.table} role="table" data-long={rows >= 12 || undefined}>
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
            <span role="cell">No scores here yet. Be the first.</span>
            <span role="cell" />
          </div>
        )}
        {top.map(row)}
        {skipped && (
          <div className={`${s.row} ${s.gap}`} role="presentation" aria-hidden>
            <span>⋯</span>
          </div>
        )}
        {around.map(row)}
        {data.me && !meShown && row(data.me)}
      </div>
    </>
  );
}
