import type { Tip } from "@/games/kit/FirstTimeTips";
import { MiniDisc } from "@/games/kit/DuelPieces";
import { ADJ, MILLS } from "./logic";
import { POS } from "./geometry";
import s from "./Mill.module.css";

function Mini({ you = [], ai = [], glow, dots = [] }: { you?: number[]; ai?: number[]; glow?: number[]; dots?: number[] }) {
  const p = (i: number) => [POS[i]![0] * 1.5 + 5, POS[i]![1] * 1.5 + 5] as const;
  // MiniDisc counts in squares of 30 with the middle at (15, 14).
  const at = (i: number) => ({ x: (p(i)[0] - 15) / 30, y: (p(i)[1] - 14) / 30 });
  return (
    <svg viewBox="-8 -8 176 182" width="176" height="182" className={s.mini} aria-hidden>
      <rect className={s.miniSide} x="-7" y="-1" width="174" height="174" rx="20" />
      <rect className={s.miniWood} x="-7" y="-7" width="174" height="174" rx="20" />
      <rect className={s.miniField} x="3" y="3" width="154" height="154" rx="13" />
      <path className={s.miniLine} d={ADJ.flatMap((a, i) => a.filter((j) => j > i).map((j) => `M${p(i).join(" ")}L${p(j).join(" ")}`)).join("")} />
      {glow && <polyline className={s.miniGlow} points={glow.map((i) => p(i).join(",")).join(" ")} />}
      {POS.map((_, i) => (
        <circle key={i} className={s.miniStud} cx={p(i)[0]} cy={p(i)[1]} r="4" />
      ))}
      {you.map((i) => (
        <MiniDisc key={i} {...at(i)} side="you" />
      ))}
      {ai.map((i) => (
        <MiniDisc key={i} {...at(i)} side="ai" />
      ))}
      {dots.map((i) => (
        <circle key={i} className={s.miniTake} cx={p(i)[0]} cy={p(i)[1] + 1} r="14.5" />
      ))}
    </svg>
  );
}

export const MILL_TIPS: Tip[] = [
  { title: "Place six, then slide", body: "First take turns placing your six pieces on the points. Then each turn slide one piece along a line to an empty neighbour.", art: <Mini you={[0, 9, 4]} ai={[2, 11, 14]} /> },
  { title: "Three in a row", body: "Three of yours along one side of a square make a mill. You then take one of the computer's pieces (one that isn't in a mill).", art: <Mini you={MILLS[0]} ai={[11, 14]} glow={MILLS[0]} dots={[11, 14]} /> },
  { title: "Open and close", body: "Slide a piece out of a mill and back in to make it again. Get the computer down to two pieces, or leave it no move, to win.", art: <Mini you={[0, 2, 9, 6]} ai={[3, 13, 15]} glow={[9, 1]} /> },
];
