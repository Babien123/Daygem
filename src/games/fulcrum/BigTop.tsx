import b from "@/games/kit/Backdrop.module.css";
import { createRng } from "@/platform/rng";
import s from "./Fulcrum.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** People in rows, as one outline: heads and shoulders. */
function crowd(y: number, size: number, seed: string): string {
  const rng = createRng(seed);
  let d = "";
  for (let x = -110; x < 230; x += size * rng.range(3.5, 4.4)) {
    const r = r1(size * rng.range(0.86, 1.12));
    const top = y - r * rng.range(2.3, 3);
    d += `M${r1(x - r)} ${r1(top)}a${r} ${r} 0 1 1 ${r1(r * 2)} 0a${r} ${r} 0 1 1 ${r1(-r * 2)} 0ZM${r1(x - r * 1.8)} ${r1(y + 3)}V${r1(y)}q0 ${r1(-r * 1.8)} ${r1(r * 1.8)} ${r1(-r * 1.8)}t${r1(r * 1.8)} ${r1(r * 1.8)}v3Z`;
  }
  return d;
}

/** Every other strip of canvas, from the top of the tent down to the crowd. */
const stripes = (floor: number) =>
  Array.from({ length: 11 }, (_, i) => (i - 5) * 34)
    .map((x) => `M60 -96L${60 + x - 8.5} ${floor}h17Z`)
    .join("");

const SCALLOPS = Array.from({ length: 34 }, (_, i) => i - 17);
const FLAGS = Array.from({ length: 10 }, (_, i) => i - 5).flatMap((swag) => [0.14, 0.32, 0.5, 0.68, 0.86].map((t, i) => ({ key: `${swag}-${i}`, x: (swag + t) * 172, y: 27 + 4 * 21 * t * (1 - t), tilt: (0.5 - t) * -32, n: Math.abs(swag * 5 + i) % 3 })));

/** The front row, seen from behind: a bun, a cap, a party hat, two pigtails, and one who just sits there. */
const HEADS = [
  "M-15 0a15 15 0 1 1 30 0q17 3 19 26H-34q2-23 19-26ZM-7-17a7 7 0 1 1 14 0a7 7 0 1 1-14 0Z",
  "M-15 0a15 15 0 1 1 30 0q17 3 19 26H-34q2-23 19-26ZM-16-4q0-14 16-14t16 14h9q2 4-3 4h-38Z",
  "M-14 0a14 14 0 1 1 28 0q16 3 18 26H-32q2-23 18-26Z",
  "M-14 0a14 14 0 1 1 28 0q16 3 18 26H-32q2-23 18-26ZM-14-6q-12-6-13 6t8 9ZM14-6q12-6 13 6t-8 9Z",
  "M-16 0a16 16 0 1 1 32 0q18 3 20 26H-36q2-23 20-26Z",
];
const FRONT = Array.from({ length: 27 }, (_, i) => ({ x: (i - 13) * 52 + ((i * 37) % 13) - 6, y: -15 + ((i * 23) % 9), n: (i * 3 + 1) % 5 }));

/** The big top the balancing act is on in: striped canvas, two spotlights, the crowd, and the ring on its floor. */
export function BigTop({ view, floor }: { view: string; floor: number }) {
  return (
    <span className={b.scene} aria-hidden>
      <svg viewBox={view} className={b.all}>
        <path d={stripes(floor)} className={s.canvas} />
        <path d={crowd(floor - 9, 2.5, "back row")} className={s.back} />
        <path d={crowd(floor - 4.5, 3, "front row")} className={s.front} />
        <rect x={-300} y={floor - 5.5} width={720} height={400} className={s.floor} />
        <path d={`M-300 ${floor - 5.5}h720`} className={s.rail} />
        <ellipse cx={60} cy={floor + 6} rx={62} ry={12.5} className={s.curb} />
        <ellipse cx={60} cy={floor + 4.4} rx={62} ry={12.5} className={s.sand} />
        <path d={`M-22 -110L21 ${floor + 5}a39 7 0 0 0 78 0ZM142 -110L21 ${floor + 5}a39 7 0 0 0 78 0Z`} className={s.beam} />
        <ellipse cx={60} cy={floor + 5} rx={39} ry={7} className={s.pool} />
      </svg>
      <svg className={b.ground}>
        <svg x="50%" y="100%">
          <g className={s.sit}>
            {FRONT.map((h) => (
              <g key={h.x} transform={`translate(${h.x} ${h.y})`}>
                <g className={s.guest} data-n={h.n % 3}>
                  <path d={HEADS[h.n]} className={s.head} />
                  {h.n === 2 && (
                    <>
                      <path d="M-9-10L4-34L11-8Q2-3-9-10Z" className={s.hat} />
                      <circle cx={4} cy={-35} r={3.4} fill="#fff" />
                    </>
                  )}
                </g>
              </g>
            ))}
          </g>
        </svg>
      </svg>
      <svg className={b.roof}>
        <svg x="50%">
          <g className={s.hang}>
            {SCALLOPS.map((i) => (
              <path key={i} d={`M${i * 44} -2h44v15a22 13 0 0 1 -44 0Z`} className={s.scallop} data-odd={i % 2 !== 0 || undefined} />
            ))}
            {FLAGS.map((f) => (
              <path key={f.key} d="M-7 0h14L0 15Z" transform={`translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(f.tilt)})`} className={s.flag} data-n={f.n} />
            ))}
            <path d={`M-860 27${"q86 42 172 0".repeat(10)}`} className={s.cord} />
          </g>
        </svg>
      </svg>
    </span>
  );
}
