import type { Tip } from "@/games/kit/FirstTimeTips";

type C = "y" | "a" | "t" | "";
/** A tiny 4x4 corner of the board. */
function Mini({ cells, ring = [] }: { cells: C[]; ring?: number[] }) {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120">
      {[0, 1, 2, 3].map((k) => (
        <g key={k} stroke="#4a5163" strokeWidth="1.5">
          <line x1={15} x2={105} y1={15 + k * 30} y2={15 + k * 30} />
          <line y1={15} y2={105} x1={15 + k * 30} x2={15 + k * 30} />
        </g>
      ))}
      {cells.map((c, i) => {
        const x = 15 + (i % 4) * 30;
        const y = 15 + Math.floor(i / 4) * 30;
        return (
          <g key={i}>
            {c === "y" && <circle cx={x} cy={y} r="12" fill="#f2efe6" />}
            {c === "a" && <circle cx={x} cy={y} r="12" fill="#3a4152" stroke="#9aa7c7" strokeWidth="1.5" />}
            {c === "t" && <circle cx={x} cy={y} r="11" fill="none" stroke="#f2efe6" strokeWidth="2" strokeDasharray="4 3" />}
            {ring.includes(i) && <circle cx={x} cy={y} r="15.5" fill="none" stroke="#e5675f" strokeWidth="2" />}
          </g>
        );
      })}
    </svg>
  );
}

export const SNARE_TIPS: Tip[] = [
  { title: "Stones on crossings", body: "Tap a crossing to place a stone. Stones never move. Touching stones of one colour (not diagonally) share their free crossings.", art: <Mini cells={["", "", "", "", "", "y", "a", "", "", "a", "y", "", "", "", "", ""]} /> },
  { title: "Fill the last gap", body: "A group whose last free crossing you fill is captured, and the first capture wins. A red ring marks a group with one gap left.", art: <Mini cells={["", "y", "", "", "y", "a", "y", "", "", "t", "", "", "", "", "", ""]} ring={[5]} /> },
  { title: "Run, or snare it", body: "If your group gets a red ring, extend it into its last gap to gain air. Two of your groups in danger at once can't both be saved.", art: <Mini cells={["", "a", "", "", "a", "y", "a", "", "", "t", "", "", "", "", "", ""]} ring={[5]} /> },
];
