import b from "@/games/kit/Backdrop.module.css";
import { createRng } from "@/platform/rng";
import s from "./Tick.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Everyone in the stand: a dot each, in rows. */
const FANS = (() => {
  const rng = createRng("fans");
  const out: { x: number; y: number; n: number }[] = [];
  for (let row = 0; row < 5; row++) for (let x = -230 + (row % 2) * 6; x < 630; x += 12) if (rng.next() < 0.86) out.push({ x: r1(x + rng.range(-1.6, 1.6)), y: r1(66 + row * 11 + rng.range(-1, 1)), n: rng.int(0, 5) });
  return out;
})();
const dots = (n: number) => FANS.filter((f) => f.n === n).map((f) => `M${r1(f.x - 3.4)} ${f.y}a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0Z`).join("");

/** The lanes run away from you to a point behind the watch. */
const LANES = [-3, -2, -1, 0, 1, 2, 3, 4].map((i) => `M${200 + (i - 0.5) * 20} 126L${200 + (i - 0.5) * 118} 212`).join("");

function Floodlight({ x, tilt }: { x: string; tilt: number }) {
  return (
    <svg x={x}>
      <g className={s.mast}>
        <g transform={`rotate(${tilt * -10})`}>
          <rect x={-34} y={4} width={68} height={30} rx={7} className={s.flood} />
          {[-24, -8, 8, 24].flatMap((lx) => [12, 26].map((ly) => <circle key={`${lx}-${ly}`} cx={lx} cy={ly} r={5} className={s.bulb} />))}
        </g>
      </g>
    </svg>
  );
}

/** The arena the watch is out on: floodlights, a full stand, and the running track. */
export function Track() {
  return (
    <span className={b.scene} aria-hidden>
      {/* The light falls behind the stand, so it is drawn first. */}
      <svg className={b.roof}>
        <svg x="13%">
          <path d="M-22 20L60 1100H420L22 20Z" className={s.beam} />
        </svg>
        <svg x="87%">
          <path d="M22 20L-60 1100H-420L-22 20Z" className={s.beam} />
        </svg>
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <path d="M-320 126V54H720V126Z" className={s.stand} />
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <path key={n} d={dots(n)} className={s.fan} data-n={n} />
        ))}
        <path d="M-320 48H720V56H-320Z" className={s.roofEdge} />
        <path d="M-320 118H720V130H-320Z" className={s.fence} />
        <path d="M-320 126H720V212H-320Z" className={s.clay} />
        <path d={LANES} className={s.lane} />
        <path d="M-320 141H720M-320 146H720" className={s.finish} />
      </svg>
      <svg className={b.roof}>
        <Floodlight x="13%" tilt={1} />
        <Floodlight x="87%" tilt={-1} />
      </svg>
    </span>
  );
}
