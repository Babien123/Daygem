import { ordinal, type Neighbour } from "@/platform/rank";
import s from "./RankView.module.css";

/** The players right around you on today's board, best first, with your row lit. */
export function NeighbourRows({ rows }: { rows: readonly Neighbour[] }) {
  if (rows.length < 2) return null;
  return (
    <ol className={s.near} aria-label="The players around you" data-testid="neighbours">
      {rows.map((r, i) => (
        <li key={`${r.rank}-${r.name}-${i}`} data-you={r.you || undefined} style={{ animationDelay: `${i * 60}ms` }}>
          <em className="num">{ordinal(r.rank)}</em>
          <span>{r.you ? "You" : r.name}</span>
          <b className="num">{r.score.toLocaleString("en-US")}</b>
        </li>
      ))}
    </ol>
  );
}
