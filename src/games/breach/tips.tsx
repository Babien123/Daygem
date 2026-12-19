import type { Tip } from "@/games/kit/FirstTimeTips";

function Mini({ cells, dots = [], hits = [] }: { cells: string; dots?: number[]; hits?: number[] }) {
  return (
    <svg viewBox="0 0 112 112" width="112" height="112">
      {[...cells].map((ch, i) => {
        const x = (i % 4) * 28;
        const y = Math.floor(i / 4) * 28;
        return (
          <g key={i}>
            <rect x={x} y={y} width="28" height="28" fill={(i + Math.floor(i / 4)) % 2 ? "#181b23" : "#1e222c"} />
            {ch === "y" && <circle cx={x + 14} cy={y + 14} r="9" fill="#f2efe6" />}
            {ch === "a" && <circle cx={x + 14} cy={y + 14} r="9" fill="#5b6884" />}
            {ch === "r" && <rect x={x + 6} y={y + 6} width="16" height="16" rx="4" fill="#454952" />}
            {dots.includes(i) && <circle cx={x + 14} cy={y + 14} r="4" fill="#9aa7c7" />}
            {hits.includes(i) && <circle cx={x + 14} cy={y + 14} r="12" fill="none" stroke="#e5675f" strokeWidth="2" />}
          </g>
        );
      })}
    </svg>
  );
}

export const BREACH_TIPS: Tip[] = [
  { title: "Step forward", body: "Tap a pawn, then a glowing square. Pawns move one step forward: straight or diagonal.", art: <Mini cells={"........a....y.."} dots={[8, 9, 10]} /> },
  { title: "Capture on the diagonal", body: "An enemy diagonally ahead can be taken. One straight ahead just blocks you, so don't walk into a wall.", art: <Mini cells={"....aa....y....."} dots={[]} hits={[5]} /> },
  { title: "Break through", body: "First pawn to the far row wins. Keep a few pawns home to stop runners, and use today's rocks as cover.", art: <Mini cells={"a.a.....r.....y."} /> },
];
