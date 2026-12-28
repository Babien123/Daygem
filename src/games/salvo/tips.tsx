import type { CSSProperties, ReactNode } from "react";
import { paint } from "@/components/play/palette";
import type { Tip } from "@/games/kit/FirstTimeTips";
import { FlameShape, Hull, RingsShape } from "./Fleet";
import s from "./Salvo.module.css";

const at = ([x, y]: readonly [number, number]) => `translate(${x * 40} ${y * 40})`;

/** A piece of the sea, six squares wide and three high. Shots land in turn. */
function Sea({ shots, ship, clear = [] }: { shots: Array<readonly [x: number, y: number, hit?: boolean]>; ship?: ReactNode; clear?: ReadonlyArray<readonly [number, number]> }) {
  return (
    <svg viewBox="0 0 240 120" className={s.tip} style={paint("ice")} aria-hidden>
      <rect width="240" height="120" className={s.tipSea} />
      <path d="M40 0V120M80 0V120M120 0V120M160 0V120M200 0V120M0 40H240M0 80H240" className={s.tipLine} />
      {clear.map((c) => (
        <g key={c.join()} transform={at(c)}>
          <rect width="40" height="40" className={s.tipClear} />
          <circle cx="20" cy="20" r="3.4" className={s.tipDot} />
        </g>
      ))}
      {ship}
      {shots.map(([x, y, hit], k) => (
        <g key={`${x}${y}`} transform={at([x, y])}>
          <g className={s.pop} style={{ "--k": k } as CSSProperties}>
            {hit ? <FlameShape /> : <RingsShape />}
          </g>
        </g>
      ))}
    </svg>
  );
}

const AROUND = [0, 1, 2, 3, 4].flatMap((x) => [0, 1, 2].map((y) => [x, y] as const)).filter(([x, y]) => y !== 1 || x === 0 || x === 4);

export const SALVO_TIPS: Tip[] = [
  { title: "Fire into the dark", body: "Tap a square on the enemy waters. Rings are a miss, a flame is a hit. Then the computer fires back at you.", art: <Sea shots={[[1, 0], [4, 2], [2, 1, true]]} /> },
  { title: "Follow the hit", body: "Ships lie straight, across or down. After a hit, try the squares beside it to find which way it runs.", art: <Sea shots={[[2, 1, true], [1, 1], [3, 1, true], [4, 1, true]]} /> },
  {
    title: "Read the clear water",
    body: "Ships never touch. When one sinks, the water around it is marked clear, so don't waste shots there. Sink all five before it sinks yours.",
    art: (
      <Sea
        clear={AROUND}
        ship={
          <g transform="translate(40 40)">
            <Hull size={3} side="ai" />
          </g>
        }
        shots={[[1, 1, true], [2, 1, true], [3, 1, true]]}
      />
    ),
  },
];
