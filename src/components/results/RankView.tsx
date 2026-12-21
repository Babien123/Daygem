"use client";

import { useCallback, useEffect, useState } from "react";
import { friendsLine, gapAbove, ordinal, placementText, type FriendMark, type Placement } from "@/platform/rank";
import { buzz, sfx } from "@/platform/sfx";
import { CrowdCurve } from "./CrowdCurve";
import { NeighbourRows } from "./NeighbourRows";
import { RollingRank } from "./RollingRank";
import s from "./RankView.module.css";

/**
 * Which picture goes under the place. The words on top are shared; only this part is swapped, so a
 * new concept is one more variant here.
 *   crowd       everyone's scores as a curve with your needle (falls back to the rows for a small field)
 *   neighbours  the rows right around you
 */
export type RankVariant = "crowd" | "neighbours";

/**
 * The hero of the results screen: your place, in words anyone understands.
 *   YOUR PLACE TODAY / 12th place / out of 248 players who played Outline today / Top 5% · 3,412 runs played today
 * Built from shared pieces (rolling place, crowd curve, neighbour rows).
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
  onFriend,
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
  /** Challenge a friend: from their marker on the curve or their chip under it. */
  onFriend?: (f: FriendMark) => void;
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
  const key = placement ? `${placement.kind}:${"rank" in placement ? placement.rank : ""}` : "";
  useEffect(() => setLanded(false), [key]);
  const onLand = useCallback(() => {
    setLanded(true);
    if (!skip) {
      sfx.place();
      buzz(15);
    }
  }, [skip]);

  if (!placement) {
    return (
      <section className={s.rank} data-state={waiting ? "waiting" : "none"} aria-live="polite" data-testid="rank-view">
        {waiting && (
          <>
            <div className={s.label}>Your place today</div>
            <div className={`${s.headline} ${s.ghostline}`} aria-hidden>
              <span className="skeleton" />
            </div>
            <p className={s.sub}>Finding your place among today&apos;s players…</p>
          </>
        )}
        {!waiting && <Friends friends={friends} score={score} onFriend={onFriend} />}
      </section>
    );
  }

  const text = placementText(placement, title);
  const today = placement.kind === "today" ? placement : null;
  const near = today?.near ?? [];
  const gap = gapAbove(near, score);
  const showCurve = variant === "crowd" && text.crowd && !!today?.dist;
  const showRows = !showCurve && near.length > 1;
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
      {showCurve && <CrowdCurve dist={today!.dist!} score={score} rank={today!.rank} median={today!.median} best={today!.best} friends={friends} onFriend={onFriend} />}
      {showRows && <NeighbourRows rows={near} />}
      {gap && (
        <p className={s.gap} data-testid="place-gap">
          <b className="num">{gap.points.toLocaleString("en-US")}</b> {gap.points === 1 ? "pt" : "pts"} behind {ordinal(gap.rank)}
        </p>
      )}
      <Friends friends={friends} score={score} onFriend={onFriend} />
    </section>
  );
}

function Friends({ friends, score, onFriend }: { friends: readonly FriendMark[]; score: number; onFriend?: (f: FriendMark) => void }) {
  const line = friendsLine(friends);
  if (!line) return null;
  return (
    <div className={s.friends} data-testid="place-friends">
      <p>
        {line}
        {onFriend && <span className={s.friendsHint}> · tap one to challenge</span>}
      </p>
      <ul aria-label="Friends today">
        {friends.map((f) => {
          const inner = (
            <>
              <i aria-hidden>{f.name.trim().charAt(0).toUpperCase() || "?"}</i>
              <span>{f.name}</span>
              <b className="num">{f.score.toLocaleString("en-US")}</b>
              <span className="sr-only">points, </span>
              <em className="num">
                {f.score === score ? "level" : `${f.ahead ? "+" : "−"}${Math.abs(f.score - score).toLocaleString("en-US")}`}
              </em>
            </>
          );
          return (
            <li key={f.id} data-ahead={f.ahead || undefined}>
              {onFriend ? (
                <button type="button" onClick={() => onFriend(f)} aria-label={`Challenge ${f.name}, ${f.score.toLocaleString("en-US")} points`} data-testid="friend-chip">
                  {inner}
                  <span className={s.swords} aria-hidden>
                    ⚔
                  </span>
                </button>
              ) : (
                inner
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

