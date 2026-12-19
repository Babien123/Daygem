import { IconArt } from "./Icon";

const CROWD = [
  [24, 30, 3, 3, 1, -8],
  [46, 70, 0, 1, 0, 0],
  [62, 28, 3, 3, 2, 10],
  [84, 62, 1, 2, 0, 0],
  [104, 30, 4, 0, 1, 0],
  [126, 66, 3, 4, 1, -6],
  [140, 28, 2, 1, 3, 0],
  [20, 74, 5, 5, 0, 0],
] as const;

/** Card art: a crowd of lookalike icons, the match ringed. */
export function LookoutCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {CROWD.map(([x, y, shape, color, mark, tilt], i) => (
        <g key={i} transform={`translate(${x - 9} ${y - 9}) rotate(${tilt} 9 9) scale(0.18)`}>
          <IconArt icon={{ shape, color, mark }} id={`cv${i}`} />
        </g>
      ))}
      <circle cx={104} cy={30} r={14} fill="none" stroke="#a597ff" strokeWidth={2} />
    </svg>
  );
}
