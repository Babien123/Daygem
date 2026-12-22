import { ordinal, type Neighbour } from "@/platform/rank";
import s from "./RankView.module.css";

/**
 * The board right around you, best first, with your row lit: up to five places above to chase and
 * five below. The leader stays on top when they're further up than that.
 */
export function NeighbourRows({ rows, leader }: { rows: readonly Neighbour[]; leader?: Neighbour | null }) {
  if (rows.length < 1) return null;
  const first = rows[0]!;
  const showLeader = !!leader && !leader.you && first.rank > leader.rank && !rows.some((r) => r.rank === leader.rank);
  const row = (r: Neighbour, i: number) => (
    <li key={`${r.rank}-${r.name}-${i}`} data-you={r.you || undefined} data-top={r.rank <= 3 ? r.rank : undefined} style={{ animationDelay: `${i * 45}ms` }}>
      <em className="num">{ordinal(r.rank)}</em>
      <span>
        {r.name}
        {r.you && <i> You</i>}
      </span>
      <b className="num">{r.score.toLocaleString("en-US")}</b>
    </li>
  );
  return (
    <ol className={s.near} aria-label="The players around you" data-testid="neighbours">
      {showLeader && row(leader, 0)}
      {showLeader && first.rank > leader.rank + 1 && (
        <li className={s.skip} aria-hidden>
          ⋯
        </li>
      )}
      {rows.map((r, i) => row(r, i + (showLeader ? 1 : 0)))}
    </ol>
  );
}
