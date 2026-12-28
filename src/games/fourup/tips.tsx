import type { Tip } from "@/games/kit/FirstTimeTips";
import { MiniDisc } from "@/games/kit/DuelPieces";
import s from "./FourUp.module.css";

/** The lower left corner of the rack: y = your disc, a = the computer's, s = a stone. `hi` wear the gold ring. */
function Mini({ cells, cols = 4, hi = [] }: { cells: string; cols?: number; hi?: number[] }) {
  const rows = Math.ceil(cells.length / cols);
  return (
    <svg viewBox={`-7 -7 ${cols * 30 + 14} ${rows * 30 + 19}`} width={cols * 30 + 14} height={rows * 30 + 19} aria-hidden>
      <rect className={s.miniLo} x="-6" y="0" width={cols * 30 + 12} height={rows * 30 + 11} rx="13" />
      <rect className={s.miniRack} x="-6" y="-6" width={cols * 30 + 12} height={rows * 30 + 11} rx="13" />
      {[...cells].map((ch, i) => {
        const [x, y] = [i % cols, Math.floor(i / cols)];
        const [cx, cy] = [x * 30 + 15, y * 30 + 14];
        return (
          <g key={i}>
            <circle className={s.miniHole} cx={cx} cy={cy} r="12.5" />
            {(ch === "y" || ch === "a") && <MiniDisc x={x} y={y} side={ch === "y" ? "you" : "ai"} />}
            {ch === "s" && (
              <>
                <circle className={s.miniStone} cx={cx} cy={cy} r="10.5" />
                <rect className={s.miniLo} x={cx - 4} y={cy - 4} width="8" height="8" rx="2" transform={`rotate(45 ${cx} ${cy})`} />
              </>
            )}
            {hi.includes(i) && <circle className={s.miniWin} cx={cx} cy={cy} r="13" />}
          </g>
        );
      })}
    </svg>
  );
}

export const FOURUP_TIPS: Tip[] = [
  { title: "Drop and stack", body: "Tap a column and your disc falls to the lowest free space. Four of yours in a row in any direction wins.", art: <Mini cells={"....a...ay..yyyy"} hi={[12, 13, 14, 15]} /> },
  { title: "Block the three", body: "When the computer has three in a line with a free fourth space it can reach, drop there first or it wins next move.", art: <Mini cells={"........y.y.aaa."} /> },
  { title: "Stones are dead space", body: "Today's stones, the ones with a diamond, can't be part of anyone's line. They change which columns and diagonals matter.", art: <Mini cells={"........s...sy.a"} /> },
];
