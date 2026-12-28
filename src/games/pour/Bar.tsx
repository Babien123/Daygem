import ui from "@/games/kit/EstimationUi.module.css";
import s from "./Pour.module.css";

/** What stands on the shelves: the glass of it, and how much is left inside. All stand on 0 0. */
const BOTTLES = {
  slim: { glass: "M-6.5 0q-1.5 0-1.5-1.5V-25q0-5 4.5-9V-47h7v13q4.5 4 4.5 9V-1.5q0 1.5-1.5 1.5Z", drink: "M-6 -1.5V-20H6V-1.5Z" },
  round: { glass: "M-8 0Q-13-4-13-12q0-11 9.5-14V-39h7v13q9.5 3 9.5 14Q13-4 8 0Z", drink: "M-7-1.5Q-11.5-5-11.5-11q0-3 1-5h21q1 2 1 5Q11.5-5 7-1.5Z" },
  square: { glass: "M-9.5 0q-1.5 0-1.5-1.5V-25q0-4 6.5-5.5V-37h9v6.5q6.5 1.5 6.5 5.5V-1.5q0 1.5-1.5 1.5Z", drink: "M-9.5-1.5V-15H9.5V-1.5Z" },
  tall: { glass: "M-5.5 0q-1.5 0-1.5-1.5L-6-30q.5-6 3-9V-52h6v13q2.5 3 3 9L7-1.5q0 1.5-1.5 1.5Z", drink: "M-5.5-1.5L-4.7-26H4.7L5.5-1.5Z" },
  tumbler: { glass: "M-7 0L-9-19H9L7 0Z", drink: "M-6.2-1.5L-7.3-11H7.3L6.2-1.5Z" },
} as const;
type Kind = keyof typeof BOTTLES;

/** The shelves, from the top down: what stands where, and its colour. Past 0 and 200 only wide boards see it. */
const SHELVES: readonly { y: number; row: readonly [kind: Kind, x: number, hue: number][] }[] = [
  { y: 46, row: [["slim", 14, 0], ["round", 40, 1], ["tall", 63, 2], ["square", 84, 3], ["slim", -14, 2], ["square", -38, 4], ["round", -66, 0], ["tall", -90, 3], ["slim", 192, 1], ["round", 218, 2], ["square", 246, 0], ["tall", 270, 4], ["slim", 292, 3]] },
  { y: 108, row: [["tumbler", 10, 3], ["tall", 31, 4], ["round", 172, 0], ["slim", 193, 3], ["round", -16, 1], ["slim", -42, 0], ["square", -66, 2], ["tumbler", -92, 1], ["tall", 214, 2], ["square", 236, 4], ["tumbler", 260, 0], ["round", 286, 1]] },
  { y: 170, row: [["square", 9, 1], ["slim", 191, 4], ["tall", -14, 3], ["round", -38, 2], ["slim", -64, 4], ["round", -90, 0], ["square", 215, 3], ["tall", 238, 0], ["round", 262, 2], ["slim", 288, 4]] },
];
const LAMPS = [30, -46, 250, 326, -122];

/** The bar behind the glass: bottles on lit shelves, and lamps hanging over the counter. */
export function Bar() {
  return (
    <svg viewBox="0 -4 200 272" className={ui.svg} aria-hidden>
      {SHELVES.map(({ y, row }) => (
        <g key={y}>
          <rect x={-500} y={y - 57} width={1200} height={57} className={s.niche} />
          {row.map(([kind, x, hue]) => (
            <g key={x} transform={`translate(${x} ${y})`} className={s.stock} data-hue={hue}>
              <path d={BOTTLES[kind].glass} className={s.bottleGlass} />
              <path d={BOTTLES[kind].drink} className={s.bottleDrink} />
            </g>
          ))}
          <rect x={-500} y={y} width={1200} height={4.5} className={s.shelf} />
          <rect x={-500} y={y} width={1200} height={1.2} className={s.shelfEdge} />
        </g>
      ))}
      {LAMPS.map((x) => (
        <g key={x} transform={`translate(${x} 13)`}>
          <g className={s.pendant}>
            <path d="M-13 5L-54 220H54L13 5Z" className={s.cone} />
            <path d="M0-200V-8" className={s.cord} />
            <path d="M-15 5Q-13-10 0-10T15 5Z" className={s.shade} />
            <ellipse cy={5} rx={9} ry={2.6} className={s.bulb} />
          </g>
        </g>
      ))}
    </svg>
  );
}
