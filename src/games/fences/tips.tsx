import type { Tip } from "@/games/kit/FirstTimeTips";
import { Sheep } from "./Animals";
import s from "./Fences.module.css";

/** Two plots side by side: posts 70 apart, the fences given as [x, y, across?] from their left or upper post. */
type Fence = [x: number, y: number, across: boolean];

function Plots({ fences, claimed, risky }: { fences: Fence[]; claimed?: boolean; risky?: Fence }) {
  const at = (x: number, y: number) => [25 + x * 70, 38 + y * 70] as const;
  const rail = ([x, y, across]: Fence, who: string) => {
    const [px, py] = at(x, y);
    return (
      <g key={`${x}${y}${across}`} className={s.rails} data-who={who} style={{ animation: "none" }}>
        <rect className={s.railLo} x={across ? px : px - 4} y={across ? py - 8 : py - 12} width={across ? 70 : 9} height={across ? 8 : 74} rx="4" />
        <rect className={s.rail} x={across ? px : px - 4} y={across ? py - 10 : py - 12} width={across ? 70 : 6} height={across ? 6 : 71} rx="3" />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 190 130" width="190" height="130" className={s.mini} aria-hidden>
      <rect x="8" y="22" width="174" height="106" rx="16" fill="#1c8a52" />
      <rect x="8" y="16" width="174" height="106" rx="16" fill="#36bd74" />
      <g data-owner="you">{claimed && <rect className={s.plot} x="30" y="42" width="60" height="60" rx="9" style={{ animation: "none" }} />}</g>
      {claimed && (
        <g transform="translate(61 74)">
          <Sheep />
        </g>
      )}
      {fences.map((f) => rail(f, "you"))}
      {risky && rail(risky, "risky")}
      {[0, 1, 2].flatMap((x) =>
        [0, 1].map((y) => {
          const [px, py] = at(x, y);
          return (
            <g key={`${x}${y}`}>
              <path d={`M${px - 6} ${py - 16}v16c0 4 12 4 12 0v-16z`} fill="#d9ac68" />
              <ellipse cx={px} cy={py - 16} rx="6" ry="3" fill="#fff0cf" />
            </g>
          );
        }),
      )}
    </svg>
  );
}

export const FENCES_TIPS: Tip[] = [
  { title: "Close the fourth side", body: "Tap between two posts to build a fence. Whoever builds the fourth side of a plot claims it and builds again straight away.", art: <Plots fences={[[0, 0, true], [0, 0, false], [0, 1, true], [1, 0, false]]} claimed /> },
  { title: "Don't build the third side", body: "A fence that leaves a plot with three sides hands it to the computer. When you hover a fence like that, it turns red.", art: <Plots fences={[[1, 0, true], [2, 0, false]]} risky={[1, 1, true]} /> },
  { title: "The endgame is about chains", body: "Late on, every fence gives something away. Give away the shortest chain. Pro move: when taking a long chain, leave the last two plots so the computer has to open the next one.", art: <Plots fences={[[0, 0, true], [1, 0, true], [0, 1, true], [1, 1, true], [0, 0, false]]} /> },
];
