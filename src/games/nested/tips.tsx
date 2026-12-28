import type { Tip } from "@/games/kit/FirstTimeTips";
import s from "./Nested.module.css";

/** Nine boards of nine: `hot` is where you play, `mark` a ring in one of its squares, `send` where that sends the computer, `won` boards of yours. */
function Big({ hot, mark, send, won = [] }: { hot?: number; mark?: [number, number]; send?: number; won?: number[] }) {
  return (
    <svg viewBox="-7 -7 170 176" width="170" height="176" className={s.mini} aria-hidden>
      <rect className={s.miniSide} x="-6" y="0" width="168" height="168" rx="17" />
      <rect className={s.miniPlate} x="-6" y="-6" width="168" height="168" rx="17" />
      {Array.from({ length: 9 }, (_, b) => {
        const [x, y] = [(b % 3) * 53, Math.floor(b / 3) * 53];
        const mine = won.includes(b);
        return (
          <g key={b} className={s.miniBoard} data-tone={mine ? "won" : b === hot ? "hot" : b === send ? "send" : undefined}>
            <rect className={s.miniLo} x={x} y={y + 3} width="50" height="50" rx="9" />
            <rect x={x} y={y} width="50" height="50" rx="9" />
            {mine ? (
              <circle className={s.miniWon} cx={x + 25} cy={y + 25} r="14" />
            ) : (
              Array.from({ length: 9 }, (_, c) => <rect key={c} className={s.miniCell} x={x + 4 + (c % 3) * 14.5} y={y + 4 + Math.floor(c / 3) * 14.5} width="13" height="13" rx="3" />)
            )}
            {mark?.[0] === b && <circle className={s.miniRing} cx={x + 10.5 + (mark[1] % 3) * 14.5} cy={y + 10.5 + Math.floor(mark[1] / 3) * 14.5} r="4.4" />}
          </g>
        );
      })}
      {mark && send !== undefined && <path className={s.miniArrow} d="M100 58C110 44 112 40 118 34M108 34h11v11" />}
    </svg>
  );
}

export const NESTED_TIPS: Tip[] = [
  { title: "Play in the glowing board", body: "Today you open in the board that glows. Three of your rings in a row wins that small board.", art: <Big hot={4} /> },
  { title: "Your square picks their board", body: "A ring in the top-right square of any board sends the computer to the top-right board. Think about where you are sending it.", art: <Big hot={4} mark={[4, 2]} send={2} /> },
  { title: "Three boards wins", body: "Win three small boards in a row to win at once. If you are sent to a finished board, play anywhere. Otherwise most boards wins.", art: <Big won={[0, 4, 8]} /> },
];
