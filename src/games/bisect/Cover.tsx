import { centroid, idealCut, lineInBox, split } from "./geometry";
import { createRounds } from "./logic";

/** Card art: a shape cut in two, pieces nudged apart. */
export function BisectCover() {
  // The first seed whose opening shape is the guitar, so the card art is stable.
  let shape = createRounds("cover:0")[0]!.shape;
  for (let i = 0; i < 200; i++) {
    const r = createRounds(`cover:${i}`)[0]!;
    if (r.name === "Guitar") {
      shape = r.shape;
      break;
    }
  }
  // A true halving cut, so the label is honest.
  const [p, q] = idealCut(shape, [20, 40], [80, 58], 0.5);
  const { left, right } = split(shape, p, q);
  const full = lineInBox(p, q, -20, 120)!;
  const n = [-(q[1] - p[1]), q[0] - p[0]];
  const len = Math.hypot(n[0]!, n[1]!);
  const off = (sgn: number) => `translate(${((n[0]! / len) * 2.6 * sgn).toFixed(2)} ${((n[1]! / len) * 2.6 * sgn).toFixed(2)})`;
  const poly = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y]) => `${x},${y}`).join(" ");
  const c = centroid(left);
  return (
    <svg viewBox="-20 4 140 92" aria-hidden style={{ width: "100%", height: "100%" }}>
      <polygon points={poly(left)} transform={off(1)} fill="rgba(139,124,246,0.32)" stroke="#a597ff" strokeWidth="0.5" strokeLinejoin="round" />
      <polygon points={poly(right)} transform={off(-1)} fill="rgba(233,230,223,0.10)" stroke="#e9e6df" strokeWidth="0.5" strokeLinejoin="round" />
      <line x1={full[0][0]} y1={full[0][1]} x2={full[1][0]} y2={full[1][1]} stroke="#a597ff" strokeWidth="0.45" strokeDasharray="1.6 1.2" opacity="0.7" />
      <text x={c[0]} y={c[1]} fill="#f4f4f6" fontSize="6" fontFamily="ui-monospace, monospace" textAnchor="middle" dominantBaseline="central">
        50%
      </text>
    </svg>
  );
}
