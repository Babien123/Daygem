import s from "./Parry.module.css";

/*
 * The castle yard the gem is guarded in, seen from above: paving round the shield, a flower bed in each corner, and towers and trees
 * further out. It lies still. In units of the square in the middle, 100 x 100, and nothing is cut at its edge: a wide screen shows more
 * of it on the sides, a phone more above and below.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A crown of leaves from above: a round of soft lobes. */
function crown(x: number, y: number, r: number, turn: number): string {
  const n = 8;
  const at = (i: number) => `${r1(x + Math.cos(turn + (i / n) * Math.PI * 2) * r * 0.86)} ${r1(y + Math.sin(turn + (i / n) * Math.PI * 2) * r * 0.86)}`;
  const lobe = r1(r * Math.sin(Math.PI / n) * 1.04);
  let d = `M${at(0)}`;
  for (let i = 1; i <= n; i++) d += `A${lobe} ${lobe} 0 0 1 ${at(i)}`;
  return `${d}Z`;
}

const LEAVES = [
  ["#0f7f9c", "#17a5b0", "#6fe0d8"],
  ["#13856c", "#1fb487", "#83ecc0"],
  ["#4b3ad0", "#7258ee", "#ac98ff"],
] as const;

function Tree({ x, y, r, kind }: { x: number; y: number; r: number; kind: number }) {
  const [edge, leaf, light] = LEAVES[kind % 3]!;
  return (
    <>
      <path d={crown(x + 1, y + 1.8, r, kind)} fill="#123a9c" opacity="0.5" />
      <path d={crown(x, y, r, kind)} fill={edge} />
      <path d={crown(x - r * 0.12, y - r * 0.15, r * 0.76, kind + 0.4)} fill={leaf} />
      <path d={crown(x - r * 0.26, y - r * 0.32, r * 0.4, kind)} fill={light} />
    </>
  );
}

/** A tower with a pointed roof, straight from above: eight sides, each in its own light, and a gold ball on top. */
function Tower({ x, y, r, roof }: { x: number; y: number; r: number; roof: readonly [string, string, string, string] }) {
  const corner = (i: number, reach: number) => `${r1(Math.cos(((i - 0.5) / 8) * Math.PI * 2) * reach)} ${r1(Math.sin(((i - 0.5) / 8) * Math.PI * 2) * reach)}`;
  const light = [2, 3, 2, 1, 0, 0, 1, 1];
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="2" cy="3.2" r={r * 1.24} fill="#123a9c" opacity="0.5" />
      <circle r={r * 1.22} fill="#3f7df2" />
      <circle r={r * 1.22} fill="none" stroke="#a8ccff" strokeWidth="1.6" strokeDasharray={`${r1((r * 1.22 * Math.PI * 2) / 32)} ${r1((r * 1.22 * Math.PI * 2) / 32)}`} />
      {light.map((shade, i) => (
        <path key={i} d={`M0 0L${corner(i, r)}L${corner(i + 1, r)}Z`} fill={roof[shade]} />
      ))}
      <circle r={r * 0.15} fill="#ffc83e" />
      <circle cx={-r * 0.04} cy={-r * 0.05} r={r * 0.07} fill="#fff0b8" />
    </g>
  );
}
const VIOLET = ["#c0a6ff", "#9a78ff", "#7447ee", "#5a2fd2"] as const;
const PINK = ["#ffa8d8", "#f573b8", "#d94a98", "#b23080"] as const;

/** One corner of the yard, down and to the right; the other three are the same, mirrored. */
const LAWN = "M82 60A33 33 0 0 1 60 82V170H168V60Z";
const BED = "M90.4 62.6A42 42 0 0 1 62.6 90.4A5.4 5.4 0 0 0 65.6 100.8A53 53 0 0 0 100.8 65.6A5.4 5.4 0 0 0 90.4 62.6Z";
/** Flowers along the bed: how far round it, how far out, and which colour. */
const FLOWERS = Array.from({ length: 15 }, (_, i) => {
  const turn = ((20 + (i / 14) * 50) * Math.PI) / 180;
  const out = 47.6 + (i % 3) * 2.5 - 2.5;
  return { x: r1(50 + Math.cos(turn) * out), y: r1(50 + Math.sin(turn) * out), petal: (["#ff9ed2", "#ffd76a", "#c9b2ff"] as const)[(i * 2) % 3]! };
});

export function Courtyard() {
  return (
    <svg className={s.yard} viewBox="0 0 100 100" aria-hidden>
      {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sy], n) => {
        // The lawn and its bed are mirrored whole; trees and towers only move, so the light falls the same way on all of them.
        const X = (v: number) => (sx! < 0 ? 100 - v : v);
        const Y = (v: number) => (sy! < 0 ? 100 - v : v);
        return (
          <g key={n}>
            <g transform={`translate(${sx! < 0 ? 100 : 0} ${sy! < 0 ? 100 : 0}) scale(${sx} ${sy})`}>
              <path d={LAWN} fill="#109a9e" stroke="#9cc6ff" strokeWidth="1.6" strokeLinejoin="round" />
              <path d={BED} fill="#0b7488" />
              <path d={BED} fill="#1fb08e" stroke="#7de8c0" strokeWidth="0.7" transform="translate(-0.5 -1)" />
            </g>
            {FLOWERS.map(({ x, y, petal }, i) => (
              <g key={i}>
                <path d={crown(X(x), Y(y) - 0.8, 1.7, i)} fill={petal} />
                <circle cx={X(x)} cy={Y(y) - 0.8} r="0.6" fill="#ffffff" />
              </g>
            ))}
            <Tree x={X(121)} y={Y(74)} r={7.4} kind={n + 1} />
            <Tree x={X(132)} y={Y(93)} r={8.4} kind={n} />
            <Tree x={X(113)} y={Y(96)} r={6} kind={n + 2} />
            <Tree x={X(72)} y={Y(116)} r={7} kind={n} />
            <Tree x={X(80)} y={Y(134)} r={7.6} kind={n + 1} />
            <Tower x={X(98)} y={Y(118)} r={9} roof={n % 3 ? VIOLET : PINK} />
            <Tree x={X(183)} y={Y(72)} r={6.4} kind={n} />
            <Tree x={X(192)} y={Y(92)} r={8.6} kind={n + 1} />
            <Tree x={X(212)} y={Y(76)} r={8} kind={n + 2} />
          </g>
        );
      })}
      {/* The paving round the shield. */}
      <circle cx="50" cy="50" r="33" fill="#2f6df2" />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#9cc6ff" strokeWidth="1.4" />
      <circle cx="50" cy="50" r="27.4" fill="none" stroke="#5c97ff" strokeWidth="10" strokeDasharray="7.8 0.8" />
      <circle cx="50" cy="50" r="27.4" fill="none" stroke="#3f7ff8" strokeWidth="10" strokeDasharray="7.8 9.4" strokeDashoffset="8.6" />
      <circle cx="50" cy="50" r="21.6" fill="none" stroke="#9cc6ff" strokeWidth="0.5" />
    </svg>
  );
}

/** Two towers along the side of a wide yard, a fixed way in from its edge, so that no screen cuts one in half. */
export function Towers({ side }: { side: "west" | "east" }) {
  const x = side === "west" ? 17 : 23;
  return (
    <svg className={`${s.towers} ${s[side]}`} viewBox="0 0 40 100" aria-hidden>
      <Tower x={x} y={20} r={12} roof={side === "west" ? VIOLET : PINK} />
      <Tower x={x} y={80} r={12} roof={side === "west" ? PINK : VIOLET} />
    </svg>
  );
}
