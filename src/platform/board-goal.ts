import { type BoardRange, rangeInfo } from "./board-range";
import { gapAbove, type Neighbour, ordinal } from "./rank";

/** What a board has to say for itself in one line: something to go for, never just a number. */
export interface BoardGoal {
  /** Your place, or how many have played. */
  tag: string;
  line: string;
  /** You hold first place. */
  lead: boolean;
}

interface Board {
  players: number;
  top: readonly Neighbour[];
  me: Neighbour | null;
  near?: readonly Neighbour[];
  range?: BoardRange;
}

const n = (x: number) => x.toLocaleString("en-US");
const points = (x: number) => `${n(x)} ${x === 1 ? "point" : "points"}`;

export function boardGoal(b: Board): BoardGoal {
  const { me, players, top } = b;
  if (players === 0) return { tag: "", line: "No scores yet. Be the first", lead: false };
  if (me) {
    const tag = `#${n(me.rank)} ${rangeInfo(b.range ?? "day").when}`;
    if (me.rank === 1) {
      const second = top.find((r) => !r.you);
      const by = second ? me.score - second.score : 0;
      return { tag, line: !second ? "Only you so far" : by > 0 ? `You lead by ${points(by)}` : "Level at the top", lead: true };
    }
    const gap = gapAbove(b.near, me.score);
    return { tag, line: gap ? `${points(gap.points)} to ${ordinal(gap.rank)} place` : "One more point moves you up", lead: false };
  }
  const third = top[2];
  return {
    tag: `${n(players)} ${players === 1 ? "player" : "players"}`,
    line: third ? `Beat ${n(third.score)} to reach the top 3` : top[0] ? `Beat ${n(top[0].score)} to take 1st place` : "See the scores",
    lead: false,
  };
}
