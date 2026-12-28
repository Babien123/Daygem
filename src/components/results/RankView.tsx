"use client";

import { type ReactNode, useCallback, useEffect, useState } from "react";
import { usePhone } from "@/components/mobile/usePhone";
import { effectLine, foldRows, friendsLine, gapAbove, ordinal, placementText, type FriendMark, type Placement } from "@/platform/rank";
import { buzz, sfx } from "@/platform/sfx";
import { CIcon } from "@/components/console/icons";
import { CrowdCurve } from "./CrowdCurve";
import { NeighbourRows } from "./NeighbourRows";
import { RollingRank } from "./RollingRank";
import s from "./RankView.module.css";

/**
 * What goes under the place. The rows right around you always show; this picks what follows them.
 *   crowd       everyone's scores as a curve with your needle (needs a big enough field)
 *   neighbours  nothing more
 */
export type RankVariant = "crowd" | "neighbours";

/**
 * The hero of the results screen: your place, in words anyone understands.
 *   YOUR PLACE TODAY / 12th place / out of 248 players who played Outline today / Top 5% · 3,412 runs played today
 * then the board itself: five players above you, you, five below. Built from shared pieces (rolling
 * place, neighbour rows, crowd curve).
 */
export function RankView({
  placement,
  waiting,
  title,
  score,
  variant = "crowd",
  skip = false,
  delayMs = 600,
  best = false,
  friends = [],
  tabs,
  note,
  after,
}: {
  placement: Placement | null;
  /** Still asking the server: hold the space, show nothing made up. */
  waiting: boolean;
  title: string;
  score: number;
  variant?: RankVariant;
  skip?: boolean;
  delayMs?: number;
  /** A personal best: lets the landing shimmer gold as a top place does. */
  best?: boolean;
  /** Friends who played the same daily (from their friend codes). */
  friends?: readonly FriendMark[];
  /** The period control (today, week, month, all time), over the rows. */
  tabs?: ReactNode;
  /** A line about this run instead of its effect on the place (e.g. it is being checked). */
  note?: string | null;
  /** Under the rows (the name form). */
  after?: ReactNode;
}) {
  // The place is revealed a beat after the screen opens (or as soon as a late answer arrives).
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (skip) {
      setGo(true);
      return;
    }
    const id = window.setTimeout(() => setGo(true), delayMs);
    return () => window.clearTimeout(id);
  }, [delayMs, skip]);
  const [landed, setLanded] = useState(false);
  const key = placement ? `${placement.kind}:${"range" in placement ? placement.range : ""}:${"rank" in placement ? placement.rank : ""}` : "";
  useEffect(() => setLanded(false), [key]);
  const onLand = useCallback(() => {
    setLanded(true);
    if (!skip) {
      sfx.place();
      buzz(15);
    }
  }, [skip]);

  // Phones start with the rows closest to you; the rest are one tap away, and stay open across the period tabs.
  const phone = usePhone();
  const [allRows, setAllRows] = useState(false);

  if (!placement) {
    return (
      <section className={s.rank} data-state={waiting ? "waiting" : "none"} aria-live="polite" data-testid="rank-view">
        {waiting && (
          <>
            <div className={s.label}>Your place today</div>
            <div className={`${s.headline} ${s.ghostline}`} aria-hidden>
              <span className="skeleton" />
            </div>
            <p className={s.sub}>Finding your place on the leaderboard…</p>
          </>
        )}
        {!waiting && note && <p className={s.effect}>{note}</p>}
        {!waiting && <Friends friends={friends} score={score} />}
      </section>
    );
  }

  const text = placementText(placement, title);
  const today = placement.kind === "today" ? placement : null;
  const near = today?.near ?? [];
  // The place belongs to your best score; this run may be a lower one.
  const mine = today?.score ?? score;
  const gap = gapAbove(near, mine);
  const effect = today && !note ? effectLine(today) : null;
  const showCurve = variant === "crowd" && text.crowd && !!today?.dist;
  const showRows = near.length > 0;
  const folded = phone ? foldRows(near) : near;
  // The leader's row stays on top of a folded board, so it isn't one of the hidden ones.
  const lead = today?.leader?.rank;
  const hidden = near.filter((r) => !folded.includes(r) && r.rank !== lead).length;
  const rolls = text.rank !== null && text.from !== null;
  const settled = landed || !rolls;
  const shimmer = settled && (text.tier === "gold" || text.tier === "top" || best);

  return (
    <section className={s.rank} data-kind={placement.kind} data-tier={text.tier} data-go={go || undefined} data-landed={settled && go ? true : undefined} data-shimmer={shimmer || undefined} data-friends={friends.length > 0 || undefined} data-testid="rank-view">
      <div className={s.label}>{text.label}</div>
      <div className={s.headline} data-testid="place" data-place={text.rank ?? undefined}>
        <span aria-hidden>
          {rolls ? (
            <>
              {placement.kind === "runs" && "Your "}
              <RollingRank rank={text.rank!} from={text.from!} go={go} skip={skip} onLand={onLand} />
              {placement.kind === "runs" ? " best" : " place"}
            </>
          ) : (
            text.headline
          )}
        </span>
        <span className="sr-only">{text.spoken}</span>
        <i className={s.ring} aria-hidden />
      </div>
      {text.sub && (
        <p className={s.sub} aria-hidden data-testid="place-sub">
          {text.sub.before}
          {text.sub.strong && <b>{text.sub.strong}</b>}
          {text.sub.after}
        </p>
      )}
      {text.pill && (
        <div className={`${s.pill} num`} data-testid="place-pill">
          {text.pill}
        </div>
      )}
      {(note || effect) && (
        <p className={s.effect} data-up={(effect && effect.up > 0) || undefined} data-testid="run-effect">
          {effect && effect.up > 0 && <span aria-hidden>▲ </span>}
          {note ?? effect!.text}
        </p>
      )}
      {today && tabs}
      {gap && (
        <p className={s.gap} data-testid="place-gap">
          <b>{gap.points.toLocaleString("en-US")} {gap.points === 1 ? "point" : "points"}</b> to pass {near.find((r) => r.rank === gap.rank && !r.you)?.name ?? ordinal(gap.rank)}
        </p>
      )}
      {showRows && <NeighbourRows key={today!.range} rows={allRows ? near : folded} leader={today!.leader} />}
      {hidden > 0 && (
        <button type="button" className={s.moreRows} aria-expanded={allRows} onClick={() => setAllRows((v) => !v)} data-testid="more-rows">
          {allRows ? "Show fewer" : `Show ${hidden} more players`}
          <CIcon name="chev" size={16} />
        </button>
      )}
      {today && after}
      {showCurve && <CrowdCurve dist={today!.dist!} score={mine} rank={today!.rank} median={today!.median} best={today!.best} friends={friends} />}
      <Friends friends={friends} score={score} />
    </section>
  );
}

function Friends({ friends, score }: { friends: readonly FriendMark[]; score: number }) {
  const line = friendsLine(friends);
  if (!line) return null;
  return (
    <div className={s.friends} data-testid="place-friends">
      <p>{line}</p>
      <ul aria-label="Friends today">
        {friends.map((f) => (
          <li key={f.id} data-ahead={f.ahead || undefined}>
            <i aria-hidden>{f.name.trim().charAt(0).toUpperCase() || "?"}</i>
            <span>{f.name}</span>
            <b className="num">{f.score.toLocaleString("en-US")}</b>
            <span className="sr-only">points, </span>
            <em className="num">
              {f.score === score ? "level" : `${f.ahead ? "+" : "−"}${Math.abs(f.score - score).toLocaleString("en-US")}`}
            </em>
          </li>
        ))}
      </ul>
    </div>
  );
}

