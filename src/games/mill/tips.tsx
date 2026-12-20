import type { Tip } from "@/games/kit/FirstTimeTips";
import { ADJ, MILLS } from "./logic";
import { POS } from "./geometry";

function Mini({ you = [], ai = [], glow, dots = [] }: { you?: number[]; ai?: number[]; glow?: number[]; dots?: number[] }) {
  const p = (i: number) => [POS[i]![0] * 1.2 + 4, POS[i]![1] * 1.2 + 4] as const;
  return (
    <svg viewBox="0 0 128 128" width="128" height="128">
      {ADJ.flatMap((a, i) => a.filter((j) => j > i).map((j) => <line key={`${i}-${j}`} x1={p(i)[0]} y1={p(i)[1]} x2={p(j)[0]} y2={p(j)[1]} stroke="#3d4455" strokeWidth="2" />))}
      {glow && <polyline points={glow.map((i) => p(i).join(",")).join(" ")} fill="none" stroke="#9be3b4" strokeWidth="5" strokeLinecap="round" opacity="0.8" />}
      {POS.map((_, i) => {
        const [x, y] = p(i);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="3" fill="#3d4455" />
            {you.includes(i) && <circle cx={x} cy={y} r="8" fill="#f2efe6" />}
            {ai.includes(i) && <circle cx={x} cy={y} r="8" fill="#3a4152" stroke="#9aa7c7" strokeWidth="1.5" />}
            {dots.includes(i) && <circle cx={x} cy={y} r="8" fill="none" stroke="#e5675f" strokeWidth="2" />}
          </g>
        );
      })}
    </svg>
  );
}

export const MILL_TIPS: Tip[] = [
  { title: "Place six, then slide", body: "First take turns placing your six pieces on the points. Then each turn slide one piece along a line to an empty neighbour.", art: <Mini you={[0, 9, 4]} ai={[2, 11, 14]} /> },
  { title: "Three in a row", body: "Three of yours along one side of a square make a mill. You then take one of the computer's pieces (one that isn't in a mill).", art: <Mini you={MILLS[0]} ai={[11, 14]} glow={MILLS[0]} dots={[11, 14]} /> },
  { title: "Open and close", body: "Slide a piece out of a mill and back in to make it again. Get the computer down to two pieces, or leave it no move, to win.", art: <Mini you={[0, 2, 9, 6]} ai={[3, 13, 15]} glow={[9, 1]} /> },
];
