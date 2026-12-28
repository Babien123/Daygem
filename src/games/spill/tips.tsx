import type { Tip } from "@/games/kit/FirstTimeTips";
import { regionPath } from "@/games/kit/grid-outline";
import { AI, YOU } from "./logic";
import { PoolShape, Tiles } from "./Pools";
import s from "./Spill.module.css";

const COLUMNS = 7;
const before = [3, 2, 2, 0, 4, 1, 5, 3, 2, 1, 0, 4, 0, 1, 0, 4, 2, 2, 5, 3, 3, 1, 0, 4, 2, 1, 5, 0];

interface MiniProps {
  cells?: number[];
  mine: number[];
  theirs?: number[];
  colour: number;
  foe?: number;
  /** Squares outlined as yours to take. */
  next?: number[];
  /** Lets the new colour run out over the old one, again and again. */
  flow?: { from: number[]; colour: number };
}

/** Seven by four squares of the board. */
function Mini({ cells = before, mine, theirs = [], colour, foe = 0, next, flow }: MiniProps) {
  const owners = (you: number[]) => cells.map((_, i) => (you.includes(i) ? YOU : theirs.includes(i) ? AI : 0));
  const pool = (you: number[], k: number, swell?: number) => <PoolShape side="you" colour={k} owner={owners(you)} columns={COLUMNS} spring={0} swell={swell} />;
  return (
    <svg viewBox="-0.35 -0.35 7.7 4.85" className={s.mini} aria-hidden>
      <rect x="-0.3" y="-0.1" width="7.6" height="4.55" rx="0.5" className={s.plateLo} />
      <rect x="-0.3" y="-0.3" width="7.6" height="4.55" rx="0.5" className={s.plate} />
      <Tiles colours={cells} columns={COLUMNS} />
      {theirs.length > 0 && <PoolShape side="ai" colour={foe} owner={owners([])} columns={COLUMNS} spring={27} />}
      {flow && pool(flow.from, flow.colour)}
      {next && <path d={regionPath(COLUMNS, cells.map((_, i) => (next.includes(i) ? 1 : 0)), 1, 0.03, 0.26, 0.2)} className={`${s.preview} ${s.blink}`} />}
      <g className={flow && s.again}>{pool(mine, colour, flow && 5)}</g>
    </svg>
  );
}

export const SPILL_TIPS: Tip[] = [
  { title: "Pick a colour", body: "Your pool (white edge, top left) turns the colour you pick and soaks up every touching square of that colour.", art: <Mini mine={[0, 7]} colour={3} next={[1, 2, 8]} /> },
  { title: "Flood along", body: "Pick jade and every touching jade square joins you, and the squares touching those, and so on. The buttons show how many you'd gain.", art: <Mini mine={[0, 7, 1, 2, 8]} colour={2} flow={{ from: [0, 7], colour: 3 }} /> },
  { title: "Block and cut off", body: "You can't pick the computer's colour, and it can't pick yours. Grab the gaps between rocks to wall it in. Over half the board wins.", art: <Mini cells={[2, 2, 2, -1, 4, 4, 4, 2, 2, 2, -1, 1, 4, 4, 2, 2, 2, 2, 5, 4, 4, 3, 2, 1, -1, 3, 0, 4]} mine={[0, 1, 2, 7, 8, 9, 14, 15, 16, 17, 22]} theirs={[4, 5, 6, 12, 13, 19, 20, 27]} colour={2} foe={4} /> },
];
