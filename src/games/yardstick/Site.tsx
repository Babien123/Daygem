import b from "@/games/kit/Backdrop.module.css";
import { createRng } from "@/platform/rng";
import s from "./Yardstick.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Far houses, no two alike, so nothing on the horizon can be used as a ruler. */
function houses(seed: string, low: number, high: number): string {
  const rng = createRng(seed);
  let d = "M-320 210V170";
  for (let x = -320; x < 720; ) {
    const w = rng.range(17, 41);
    const top = 190 - rng.range(low, high);
    d += rng.range(0, 1) < 0.3 ? `H${r1(x)}V${r1(top + 9)}L${r1(x + w / 2)} ${r1(top)}L${r1(x + w)} ${r1(top + 9)}` : `H${r1(x)}V${r1(top)}H${r1(x + w)}`;
    x += w + rng.range(0, 9);
  }
  return `${d}V210Z`;
}
const FAR = houses("far houses", 34, 92);
const NEAR = houses("near houses", 14, 48);

/** The cross-bracing of a mast or an arm: a zigzag between two edges. */
const zigzag = (n: number, at: (i: number) => [number, number]) => `M${Array.from({ length: n }, (_, i) => at(i).map(r1).join(" ")).join("L")}`;

/** A tower crane. `load` hangs `drop` below the arm. */
function Crane({ x, top, reach, drop, flip = false }: { x: number; top: number; reach: number; drop: number; flip?: boolean }) {
  const steps = Math.round((190 - top) / 11);
  const arm = Math.round(reach / 10);
  return (
    <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}>
      <path d={`M-5 192V${top}M5 192V${top}${zigzag(steps, (i) => [i % 2 ? 5 : -5, 190 - i * 11])}`} className={s.mast} />
      <path d={`M-42 ${top}H${reach}M-5 ${top - 8}H${reach - 8}L${reach} ${top}${zigzag(arm, (i) => [i * 10, i % 2 ? top - 8 : top])}`} className={s.arm} />
      <path d={`M0 ${top - 30}L-40 ${top}M0 ${top - 30}L${reach * 0.62} ${top - 8}M-5 ${top}L0 ${top - 30}L5 ${top}`} className={s.stay} />
      <rect x={-46} y={top - 1} width={17} height={15} rx={2} className={s.weight} />
      <rect x={-7} y={top + 1} width={17} height={14} rx={3} className={s.cab} />
      <path d={`M${reach * 0.7} ${top}v${drop}`} className={s.cable} />
      <path d={`M${reach * 0.7} ${top + drop}l-11 11h22Z`} className={s.cable} />
      <rect x={reach * 0.7 - 13} y={top + drop + 11} width={26} height={15} rx={2.5} className={s.load} />
      <circle cx={0} cy={top - 32} r={2.6} className={s.light} />
    </g>
  );
}

const CLOUD = "M4 24a11 11 0 0 1 3-21.6a17 17 0 0 1 32-2a13 13 0 0 1 21 7a9 9 0 0 1 3 16.6Z";

/** The building site the bars are cut for: houses far off, two cranes, a house on its way up, cones along the fence. */
export function Site() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.roof}>
        {[
          ["12%", 46, 1],
          ["57%", 22, 1.35],
          ["83%", 96, 0.85],
        ].map(([x, y, size]) => (
          <svg key={x} x={x} y={y}>
            <path d={CLOUD} className={s.cloud} transform={`scale(${size})`} />
          </svg>
        ))}
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <path d={FAR} className={s.far} />
        <path d={NEAR} className={s.near} />
        <Crane x={322} top={44} reach={128} drop={34} flip />
        <Crane x={-92} top={74} reach={96} drop={22} />
        <Crane x={498} top={62} reach={90} drop={40} />
        {/* A house on its way up, every room its own size. */}
        <path d="M34 192V106H150V192M34 129H150M34 163H150M57 192V106M94 192V106M126 192V106M34 106V90M57 106V97M94 106V86" className={s.frame} />
        <path d="M37 160h17v-28H37ZM97 189h26v-23H97ZM60 160h31v-28H60Z" className={s.wall} />
        <path d="M150 192V128M168 192V128M150 178H168M150 159H168M150 145H168M150 128H168" className={s.ladder} />
        <path d="M-320 210V189Q-90 183 60 188T410 186T720 189V210Z" className={s.earth} />
        {[196, 246, 380, -40, 452].map((x) => (
          <g key={x} transform={`translate(${x} 190)`}>
            <path d="M-5-14h4l6 14h-16Z" className={s.cone} transform="translate(3 0)" />
            <path d="M-7-6h9l1.6 3.600h-12.2Z" fill="#fff" transform="translate(2.6 0)" />
          </g>
        ))}
      </svg>
    </span>
  );
}
