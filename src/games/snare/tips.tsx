import type { ReactNode } from "react";
import type { Tip } from "@/games/kit/FirstTimeTips";
import { type Chain, Chains, StoneShape, U, Wood } from "./Goban";
import s from "./Snare.module.css";

const at = (i: number) => `translate(${(i % 4) * U} ${Math.floor(i / 4) * U})`;

/** A piece of the board, four crossings wide and three high. */
function Mini({ stones, danger, children }: { stones: Chain[]; danger?: Chain; children?: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${4 * U} ${3 * U}`} className={s.tip} aria-hidden>
      <Wood n={4} open="lrtb" />
      {danger && (
        <g className={s.tipGlow}>
          <Chains chains={[danger]} n={4} />
        </g>
      )}
      <Chains chains={stones} n={4} />
      {stones.flatMap((g) =>
        g.stones.map((i) => (
          <g key={i} transform={at(i)}>
            <StoneShape side={g.side} />
          </g>
        )),
      )}
      {children}
    </svg>
  );
}

/** The stone that is put down while you watch, and the gap it fills. */
const Put = ({ i, gap }: { i: number; gap?: boolean }) => (
  <g transform={at(i)}>
    {gap && <circle cx={U / 2} cy={U / 2 - 1} r="19" className={s.tipGap} />}
    <g className={s.tipPut}>
      <StoneShape side="you" />
    </g>
  </g>
);

const you = (...stones: number[]): Chain => ({ side: "you", stones, air: 9 });
const ai = (...stones: number[]): Chain => ({ side: "ai", stones, air: 9 });

export const SNARE_TIPS: Tip[] = [
  {
    title: "Stones on crossings",
    body: "Tap a crossing to place a stone. Stones never move. Touching stones of one colour (not diagonally) share their free crossings.",
    art: (
      <Mini stones={[you(5, 9), ai(6), ai(3)]}>
        <Put i={4} />
      </Mini>
    ),
  },
  {
    title: "Fill the last gap",
    body: "A group whose last free crossing you fill is captured, and the first capture wins. A red ring marks a group with one gap left.",
    art: (
      <Mini stones={[you(1), you(4), you(9)]} danger={{ side: "ai", stones: [5], air: 1 }}>
        <g transform={at(5)}>
          <g className={s.tipOut}>
            <StoneShape side="ai" />
          </g>
        </g>
        <Put i={6} gap />
      </Mini>
    ),
  },
  {
    title: "Run, or snare it",
    body: "If your group gets a red ring, extend it into its last gap to gain air. Two of your groups in danger at once can't both be saved.",
    art: (
      <Mini stones={[ai(1), ai(4), ai(9), you(5)]} danger={{ side: "you", stones: [5], air: 1 }}>
        <Put i={6} gap />
      </Mini>
    ),
  },
];
