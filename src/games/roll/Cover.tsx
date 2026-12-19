import { IDENTITY } from "@/games/kit/spatial-cube";
import { iso, pts } from "@/games/kit/spatial-iso";
import { DieSvg, Gem, GemPad } from "./Art";

/** Card art: a die on a small board, rolling toward the gem. */
export function RollCover() {
  const A = 15;
  const P = (x: number, y: number) => iso(x, y, 0, A);
  return (
    <svg viewBox="-62 -28 124 80" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 9 }, (_, c) => {
        const x = c % 3;
        const y = Math.floor(c / 3);
        return <polygon key={c} points={pts(P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1))} fill={(x + y) % 2 ? "#1b1b22" : "#17171d"} stroke="#2a2a33" strokeWidth="0.8" />;
      })}
      <GemPad x={2} y={0} want={6} A={A} />
      <DieSvg x={0} y={1} r={IDENTITY} dir={[1, 0, 0]} t={0.3} A={A} />
      <Gem x={2} y={0} A={A} won={false} />
    </svg>
  );
}
