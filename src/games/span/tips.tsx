import type { Tip } from "@/games/kit/FirstTimeTips";

const H = 0.866;
type C = "y" | "a" | "g" | "";
/** A tiny 4x4 Span board in the same tall layout as the game. */
function Mini({ cells, bridge }: { cells: C[]; bridge?: [number, number] }) {
  const n = 4;
  const S = 22;
  const pos = (i: number) => {
    const r = Math.floor(i / n);
    const c = i % n;
    return [S * (0.5 + 0.75 * c) + 4, S * H * (0.5 + r + c / 2) + 4] as const;
  };
  const hex = (x: number, y: number, k: number) => `M${x - k / 2} ${y} L${x - k / 4} ${y - (k * H) / 2} L${x + k / 4} ${y - (k * H) / 2} L${x + k / 2} ${y} L${x + k / 4} ${y + (k * H) / 2} L${x - k / 4} ${y + (k * H) / 2} Z`;
  return (
    <svg viewBox={`0 0 ${S * 3.25 + 8} ${S * H * 5.5 + 8}`} width={S * 3.25 + 8} height={S * H * 5.5 + 8}>
      {cells.map((c, i) => {
        const [x, y] = pos(i);
        return <path key={i} d={hex(x, y, S * 0.92)} fill={c === "y" ? "#f2efe6" : c === "a" ? "#39405a" : c === "g" ? "#d9b45a" : "rgba(255,255,255,0.07)"} stroke={c === "a" ? "#9aa7c7" : "none"} strokeWidth="1.2" />;
      })}
      {bridge && bridge.map((i) => {
        const [x, y] = pos(i);
        return <circle key={i} cx={x} cy={y} r="3" fill="#9be3b4" />;
      })}
    </svg>
  );
}

export const SPAN_TIPS: Tip[] = [
  { title: "Top to bottom", body: "Tap a hexagon to claim it. Build a chain of touching hexes from the top edge to the bottom edge. The computer builds left to right.", art: <Mini cells={["y", "", "", "", "y", "a", "a", "", "", "y", "", "", "", "y", "", ""]} /> },
  { title: "Block and build", body: "Your chain and its chain can't both get through, so every stone that blocks the computer also helps you. There are never draws.", art: <Mini cells={["a", "a", "y", "", "", "y", "a", "", "", "y", "", "", "", "", "", ""]} /> },
  { title: "Leap two at a time", body: "Two stones with two empty hexes between them are as good as linked: if the computer takes one, you take the other. Gold hexes count for both of you.", art: <Mini cells={["", "y", "", "", "", "", "y", "", "", "", "g", "", "", "", "", ""]} bridge={[2, 5]} /> },
];
