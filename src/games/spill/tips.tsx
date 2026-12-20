import type { Tip } from "@/games/kit/FirstTimeTips";
import { SPILL_COLOURS as C } from "./palette";

/** A 5x4 strip of squares; `mine` cells are outlined as your patch. */
function Mini({ cells, mine = [], theirs = [] }: { cells: number[]; mine?: number[]; theirs?: number[] }) {
  return (
    <svg viewBox="0 0 132 106" width="132" height="106">
      {cells.map((k, i) => {
        const x = 4 + (i % 5) * 25;
        const y = 4 + Math.floor(i / 5) * 25;
        return (
          <g key={i}>
            <rect x={x} y={y} width="23" height="23" rx="4" fill={k < 0 ? "#0b0c0f" : C[k]} opacity={mine.includes(i) || theirs.includes(i) ? 1 : 0.55} />
            {mine.includes(i) && <rect x={x + 2} y={y + 2} width="19" height="19" rx="3" fill="none" stroke="#fffdf6" strokeWidth="2" />}
            {theirs.includes(i) && <rect x={x + 2} y={y + 2} width="19" height="19" rx="3" fill="none" stroke="#1a1d26" strokeWidth="2.5" />}
          </g>
        );
      })}
    </svg>
  );
}

const before = [3, 2, 2, 0, 4, 3, 2, 1, 0, 4, 1, 2, 2, 4, 4, 0, 1, 3, 4, 1];
const after = before.map((k, i) => ([0, 1, 2, 5, 6, 11, 12].includes(i) ? 2 : k));
export const SPILL_TIPS: Tip[] = [
  { title: "Pick a colour", body: "Your patch (outlined, top-left) turns the colour you pick and soaks up every touching square of that colour.", art: <Mini cells={before} mine={[0, 5]} /> },
  { title: "Flood along", body: "Pick jade and every touching jade square joins you, and the squares touching those, and so on. The buttons show how many you'd gain.", art: <Mini cells={after} mine={[0, 1, 2, 5, 6, 11, 12]} /> },
  { title: "Block and cut off", body: "You can't pick the computer's colour, and it can't pick yours. Grab the gaps between rocks to wall it in. Over half the board wins.", art: <Mini cells={[2, 2, -1, 4, 4, 2, 2, -1, 4, 4, 2, 2, 0, 4, 4, 3, 1, -1, 4, 4]} mine={[0, 1, 5, 6, 10, 11]} theirs={[3, 4, 8, 9, 13, 14, 18, 19]} /> },
];
