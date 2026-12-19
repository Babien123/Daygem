import type { Tip } from "@/games/kit/FirstTimeTips";

function Big({ hot, mark, send }: { hot: number; mark?: [number, number]; send?: number }) {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120">
      {Array.from({ length: 9 }, (_, b) => {
        const bx = 4 + (b % 3) * 38;
        const by = 4 + Math.floor(b / 3) * 38;
        return (
          <g key={b}>
            <rect x={bx} y={by} width="36" height="36" rx="6" fill={b === hot ? "rgba(154,167,199,0.22)" : b === send ? "rgba(155,227,180,0.18)" : "#151820"} stroke={b === hot ? "#9aa7c7" : b === send ? "#9be3b4" : "#2b303d"} />
            {mark && mark[0] === b && <circle cx={bx + 6 + (mark[1] % 3) * 12} cy={by + 6 + Math.floor(mark[1] / 3) * 12} r="4" fill="none" stroke="#f2efe6" strokeWidth="2" />}
          </g>
        );
      })}
    </svg>
  );
}

export const NESTED_TIPS: Tip[] = [
  { title: "Play in the glowing board", body: "Today you open in the board that glows. Three of your rings in a row wins that small board.", art: <Big hot={4} /> },
  { title: "Your square picks their board", body: "A ring in the top-right square of any board sends the computer to the top-right board. Think about where you are sending it.", art: <Big hot={4} mark={[4, 2]} send={2} /> },
  { title: "Three boards wins", body: "Win three small boards in a row to win at once. If you are sent to a finished board, play anywhere. Otherwise most boards wins.", art: <Big hot={-1} send={-1} /> },
];
