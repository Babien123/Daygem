import { CIcon } from "@/components/console/icons";
import { Avatar } from "@/components/ui/Avatar";
import { boardGoal } from "@/platform/board-goal";
import type { BoardData } from "@/platform/server-sync";
import s from "./BoardPeek.module.css";

/**
 * Phones: the game's leaderboard in one card right under Play, so the start screen says there is one
 * without a scroll. Three places on a tall screen, just the line on a short one. Opens the full board.
 */
export function BoardPeek({ data, showYou, onOpen }: { data: BoardData | null | "loading"; /** Off when your place is already said above Play. */ showYou: boolean; onOpen: () => void }) {
  if (data === null) return null;
  const board = data === "loading" ? null : data;
  const top = board?.top.slice(0, 3) ?? [];
  const goal = board && boardGoal(board);
  // "#4 today" already stands above Play once you have played the daily.
  const tag = goal && board.me && !showYou && (board.range ?? "day") === "day" ? "" : goal?.tag;
  return (
    <button type="button" className={s.peek} onClick={onOpen} data-testid="board-peek" data-lead={goal?.lead || undefined} data-you={!!board?.me || undefined} data-empty={(board && top.length === 0) || undefined}>
      <span className={s.head}>
        <span className={s.cup}>
          <CIcon name="trophy" size={20} />
        </span>
        <span className={s.words}>
          <span className={s.title}>
            Leaderboard{tag && <span className={s.tag}>{tag}</span>}
          </span>
          <span className={s.sub} data-testid="board-goal">
            {goal?.line ?? "Loading scores"}
          </span>
        </span>
        <span className={s.faces} aria-hidden>
          {top.map((r) => (
            <Avatar key={r.rank + r.name} name={r.name} kind={r.you ? "you" : "player"} size={28} />
          ))}
        </span>
        <CIcon name="chev" size={18} className={s.chev} />
      </span>
      <span className={s.podium}>
        {[0, 1, 2].map((i) => {
          const r = top[i];
          return (
            <span key={i} className={s.place} data-place={i + 1}>
              <span className={s.face}>
                {r ? <Avatar name={r.name} kind={r.you ? "you" : "player"} size={36} /> : <span className={s.nobody} />}
                <span className={s.no}>{i + 1}</span>
              </span>
              <span className={s.who}>
                <span className={s.name}>{r ? (r.you ? "You" : r.name) : board ? "Open" : ""}</span>
                <span className={`${s.score} num`}>{r ? r.score.toLocaleString("en-US") : ""}</span>
              </span>
            </span>
          );
        })}
      </span>
    </button>
  );
}
