import type { Tip } from "@/games/kit/FirstTimeTips";

type C = "y" | "a" | "t" | "s" | "";
function Row({ cells, arc }: { cells: C[]; arc?: [number, number] }) {
  const W = cells.length * 34 + 8;
  return (
    <svg viewBox={`0 0 ${W} 64`} width={W} height="64">
      {cells.map((c, i) => (
        <g key={i} transform={`translate(${4 + i * 34} 22)`}>
          <rect width="32" height="36" rx="6" fill={i % 2 ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.025)"} />
          {(c === "y" || c === "s") && <circle cx="16" cy="18" r="12" fill="#f2efe6" stroke={c === "s" ? "#9be3b4" : "none"} strokeWidth="3" />}
          {c === "a" && <circle cx="16" cy="18" r="12" fill="#3a4152" stroke="#9aa7c7" strokeOpacity="0.7" />}
          {c === "t" && <circle cx="16" cy="18" r="9" fill="none" stroke="#9be3b4" strokeWidth="2" strokeDasharray="4 3" />}
        </g>
      ))}
      {arc && <path d={`M${20 + arc[0] * 34} 22 Q ${20 + ((arc[0] + arc[1]) / 2) * 34} 0 ${20 + arc[1] * 34} 22`} fill="none" stroke="#9be3b4" strokeWidth="2" />}
    </svg>
  );
}

export const LEAPFROG_TIPS: Tip[] = [
  { title: "Hop to take", body: "Tap a glowing stone of yours, then a ringed square. It hops over a computer stone into the gap behind and takes it.", art: <Row cells={["s", "a", "t", "a", ""]} arc={[0, 2]} /> },
  { title: "Keep going straight", body: "If another computer stone and gap follow in the same line, you may hop again in one move. No diagonals, no turning.", art: <Row cells={["s", "a", "", "a", "t"]} arc={[0, 4]} /> },
  { title: "Last jump wins", body: "Every move must take a stone. Whoever has no jump on their turn loses, so keep your jump count up and squeeze the computer's.", art: <Row cells={["y", "", "a", "a", "y"]} /> },
];
