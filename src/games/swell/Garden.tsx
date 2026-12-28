import b from "@/games/kit/Backdrop.module.css";
import { createRng } from "@/platform/rng";
import s from "./Swell.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The top of a clipped hedge, bump by bump. */
function hedge(y: number, bump: number, seed: string): string {
  const rng = createRng(seed);
  let d = `M-320 210V${y}`;
  for (let x = -320; x < 720; ) {
    const w = r1(bump * rng.range(0.7, 1.4));
    d += `a${r1(w / 2)} ${r1(w * 0.42)} 0 0 1 ${w} 0`;
    x += w;
  }
  return `${d}V210Z`;
}
const FAR = hedge(142, 54, "trees far off");
const BUSH = hedge(172, 26, "hedge");

/** The shapes the gardener has clipped. Each has a light side, and stands on a stem in a pot. */
const CUT = {
  ball: { d: "M0-58a22 22 0 1 0 .1 0Z", light: "M-6-54a15 15 0 1 0 .1 0Z", stem: 16 },
  cone: { d: "M0-82L25-12Q0-4-25-12Z", light: "M-3-70L6-14Q-8-10-19-14Z", stem: 12 },
  cube: { d: "M-21-56q0-4 4-4h34q4 0 4 4v36q0 4-4 4h-34q-4 0-4-4Z", light: "M-17-56h20v36h-20Z", stem: 16 },
  two: { d: "M0-44a19 19 0 1 0 .1 0ZM0-74a13 13 0 1 0 .1 0Z", light: "M-5-41a12 12 0 1 0 .1 0ZM-3-72a8 8 0 1 0 .1 0Z", stem: 8 },
  drop: { d: "M0-86Q26-44 20-28T0-12T-20-28T0-86Z", light: "M-2-76Q12-42 8-28T-4-16T-16-28T-2-76Z", stem: 12 },
} as const;
const TREES: readonly [kind: keyof typeof CUT, x: number, size: number][] = [
  ["ball", 34, 1.15], ["cone", 92, 0.9], ["two", 140, 0.74], ["cube", 268, 0.72], ["drop", 312, 0.9], ["ball", 366, 1.3],
  ["cone", -34, 1.2], ["cube", -96, 1], ["two", -150, 1.2], ["drop", 430, 1.2], ["cube", 488, 1.05], ["cone", 548, 1.2],
];

const FLOWERS = (() => {
  const rng = createRng("flowers");
  return Array.from({ length: 64 }, (_, i) => ({ x: r1(-300 + i * 15.6 + rng.range(-6, 6)), y: r1(rng.range(189, 198)), r: r1(rng.range(1.5, 2.7)), n: i % 3 }));
})();

/** The garden behind the shapes: trees clipped into balls, cones and cubes of every size, a hedge, and the sun coming in. */
export function Garden() {
  return (
    <span className={b.scene} aria-hidden>
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" className={`${b.all} ${s.sun}`}>
        <path d="M200-60L-60 420H60ZM200-60L150 420h96ZM200-60L330 420H470ZM200-60L560 300V120Z" />
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <path d={FAR} className={s.far} />
        <path d={BUSH} className={s.hedge} />
        {TREES.map(([kind, x, size]) => {
          const cut = CUT[kind];
          return (
            <g key={x} transform={`translate(${x} 190) scale(${size})`}>
              <path d={`M-1.8-3v${-cut.stem}h3.6v${cut.stem}Z`} className={s.stem} />
              <path d={cut.d} className={s.leaf} />
              <path d={cut.light} className={s.leafLight} />
              <path d="M-9-7h18l-2.5 11h-13Z" className={s.pot} />
            </g>
          );
        })}
        <path d="M-320 210V191Q-90 185 60 190T410 188T720 191V210Z" className={s.lawn} />
        {FLOWERS.map((f) => (
          <circle key={f.x} cx={f.x} cy={f.y} r={f.r} className={s.flower} data-n={f.n} />
        ))}
      </svg>
    </span>
  );
}
