import type { Tip } from "@/games/kit/FirstTimeTips";

const Y = "#f2efe6";
const A = "#2f3544";
function Row({ cells, arrow }: { cells: ("y" | "a" | "g" | "r" | "")[]; arrow?: boolean }) {
  return (
    <svg viewBox={`0 0 ${cells.length * 34 + 8} 44`} width={cells.length * 34 + 8} height="44">
      {cells.map((c, i) => (
        <g key={i} transform={`translate(${4 + i * 34} 4)`}>
          <rect width="32" height="36" rx="6" fill="rgba(255,255,255,0.04)" />
          {c === "y" && <circle cx="16" cy="18" r="12" fill={Y} />}
          {c === "a" && <circle cx="16" cy="18" r="12" fill={A} stroke="#9aa7c7" strokeOpacity="0.7" />}
          {c === "g" && <circle cx="16" cy="18" r="12" fill="none" stroke={Y} strokeDasharray="4 3" strokeWidth="2" />}
          {c === "r" && <path d="M6 12 L16 6 L27 11 L26 28 L8 30 Z" fill="#4a4f59" />}
        </g>
      ))}
      {arrow && <path d={`M${4 + 34 * (cells.length - 1) + 4} 42 H 20`} stroke="#9aa7c7" strokeWidth="1.5" markerEnd="" opacity="0.6" />}
    </svg>
  );
}

export const TURNCOAT_TIPS: Tip[] = [
  { title: "Trap a line", body: "Place a disc so the computer's discs sit in a straight line between it and one of yours. Every trapped disc flips to your colour.", art: <Row cells={["y", "a", "a", "g"]} arrow /> },
  { title: "Corners can't be taken back", body: "A corner disc can never be flipped, so it is gold. The squares right next to an empty corner are risky: they can hand the corner to the computer.", art: <Row cells={["y", "", "a", "y"]} /> },
  { title: "Rocks are walls", body: "Today's two rocks block lines like the board's edge, so a disc beside a rock is harder to flip. If you can't move you pass; the game ends when nobody can.", art: <Row cells={["r", "y", "a", "a"]} /> },
];
