import { bucketOf, needleAt, ordinal, type Distribution, type FriendMark } from "@/platform/rank";
import s from "./RankView.module.css";

const short = (x: number) => (Math.abs(x) >= 10_000 ? `${Math.round(x / 1000)}k` : Math.round(x).toLocaleString("en-US"));

/**
 * Everyone's scores today as a row of bars, with a needle where you landed ("You · 12th").
 * Decorative for screen readers: the same facts are in the text around it.
 */
export function CrowdCurve({ dist, score, rank, median, best, friends = [], onFriend }: { dist: Distribution; score: number; rank: number; median?: number | null; best?: number | null; /** Friends who played today: a small initial where each of them landed. */ friends?: readonly FriendMark[]; /** Tap a friend's initial to challenge them (the list under the curve does the same for keyboards). */ onFriend?: (f: FriendMark) => void }) {
  const max = Math.max(1, ...dist.counts);
  const mine = bucketOf(dist, score);
  const at = needleAt(dist, score);
  // The needle stands on your bar; its label stays inside the chart at either edge.
  const x = ((mine + 0.5) / dist.counts.length) * 100;
  const side = at > 0.78 ? "right" : at < 0.22 ? "left" : "mid";
  // Friends in the same bar sit on top of each other; a friend outside today's range is pinned to the edge.
  const stackOf = new Map<number, number>();
  const marks = friends.map((f) => {
    const b = bucketOf(dist, f.score);
    const level = stackOf.get(b) ?? 0;
    stackOf.set(b, level + 1);
    return { ...f, x: ((b + 0.5) / dist.counts.length) * 100, level };
  });
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => dist.lo + (dist.hi - dist.lo) * k);
  return (
    <div className={s.curve} aria-hidden data-testid="crowd-curve">
      <div className={s.plot}>
        <div className={s.bars}>
          {dist.counts.map((c, i) => (
            <i key={i} data-you={i === mine || undefined} style={{ height: `${c === 0 ? 0 : Math.max(3, (c / max) * 100)}%`, animationDelay: `${Math.abs(i - mine) * 14}ms` }} />
          ))}
        </div>
        {marks.map((f, i) => (
          <button
            key={f.id}
            type="button"
            tabIndex={-1}
            className={s.friend}
            data-ahead={f.ahead || undefined}
            data-testid="curve-friend"
            disabled={!onFriend}
            onClick={() => onFriend?.(f)}
            title={onFriend ? `Challenge ${f.name}` : f.name}
            style={{ left: `${f.x}%`, bottom: 4 + f.level * 20, transitionDelay: `${120 + i * 70}ms` }}
          >
            {f.name.trim().charAt(0).toUpperCase() || "?"}
          </button>
        ))}
        <div className={s.needle} style={{ left: `${x}%` }} data-side={side}>
          <span className={s.needleTag}>
            You <span>·</span> <b className="num">{ordinal(rank)}</b>
          </span>
          <span className={s.needleLine} />
        </div>
      </div>
      <div className={`${s.axis} num`}>
        {ticks.map((t, i) => (
          <span key={i}>{short(t)}</span>
        ))}
      </div>
      <div className={s.legend}>
        <span>{typeof median === "number" && <>Median <b className="num">{median.toLocaleString("en-US")}</b></>}</span>
        <span data-you>
          You <b className="num">{score.toLocaleString("en-US")}</b>
        </span>
        <span>{typeof best === "number" && <>Best <b className="num">{best.toLocaleString("en-US")}</b></>}</span>
      </div>
    </div>
  );
}
