import b from "@/games/kit/Backdrop.module.css";
import s from "./Midway.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** How far down the track of the roller coaster is at x. It ends behind the second tent. */
const track = (x: number) => {
  const wild = 118 - 40 * Math.sin((x + 34) / 37) - 10 * Math.sin(x / 17);
  const home = Math.max(0, Math.min(1, (x - 120) / 80));
  return wild + (150 - wild) * home * home * (3 - 2 * home);
};
const XS = Array.from({ length: 71 }, (_, i) => -260 + i * 7);
const RAILS = [0, 5].map((down) => `M${XS.map((x) => `${x} ${r1(track(x) + down)}`).join("L")}`).join("");
const POSTS = XS.filter((_, i) => i % 3 === 0)
  .map((x, i, all) => `M${x} ${r1(track(x))}V190${i + 1 < all.length ? `M${x} ${r1((track(x) + 190) / 2 + 6)}L${all[i + 1]} 186` : ""}`)
  .join("");
const CARS = [62, 77, 92].map((x) => ({ x, y: r1(track(x)), deg: r1((Math.atan2(track(x + 6) - track(x - 6), 12) * 180) / Math.PI) }));

const SPOKES = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
const on = (r: number, a: number) => `${r1(Math.cos(a) * r)} ${r1(Math.sin(a) * r)}`;

/** A tent with a striped roof and a pennant. */
function Tent({ x, w, h, n }: { x: number; w: number; h: number; n: number }) {
  const roof = 190 - h;
  const step = w / 6;
  return (
    <g transform={`translate(${x} 0)`}>
      <path d={`M${w * 0.06} 192V${roof - 2}H${w * 0.94}V192Z`} className={s.wall} />
      <path d={`M${w * 0.4} 192V${roof + h * 0.3}Q${w / 2} ${roof + h * 0.05} ${w * 0.6} ${roof + h * 0.3}V192Z`} className={s.door} />
      <path d={`M0 ${roof}L${w / 2} ${roof - h * 0.72}L${w} ${roof}${`q${-step / 2} 6 ${-step} 0`.repeat(6)}Z`} className={s.roof} />
      {[1, 3, 5].map((i) => (
        <path key={i} d={`M${w - step * i} ${roof}L${w / 2} ${roof - h * 0.72}L${w - step * (i + 1)} ${roof}q${step / 2} 6 ${step} 0Z`} className={s.stripe} />
      ))}
      <path d={`M${w / 2} ${roof - h * 0.7}v-17`} className={s.pole} />
      <path d={`M${w / 2} ${roof - h * 0.7 - 17}l13 4l-13 5Z`} className={s.pennant} data-n={n} />
    </g>
  );
}

const BULBS = Array.from({ length: 12 }, (_, i) => i - 6).flatMap((swag) => [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((t, i) => ({ key: `${swag}-${i}`, x: r1((swag + t) * 150), y: r1(8 + 4 * 24 * t * (1 - t)), n: Math.abs(swag * 7 + i) % 3 })));

/** The fair the line runs over at dusk: a roller coaster, a big wheel, two tents, and strings of lights above. */
export function Fair() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <path d="M-300 210V150Q-180 96-60 142T160 132T380 138T700 128V210Z" className={s.hill} />
        <path d={POSTS} className={s.posts} />
        <path d={RAILS} className={s.rails} />
        {CARS.map((c) => (
          <path key={c.x} d="M-7-9h14l-2 8h-10Z" transform={`translate(${c.x} ${c.y}) rotate(${c.deg})`} className={s.car} />
        ))}
        <g transform="translate(318 98)">
          <path d="M0 0L-36 96M0 0L36 96" className={s.legs} />
          <g className={s.wheel}>
            <circle r={64} />
            <circle r={56} />
            <path d={SPOKES.map((a) => `M0 0L${on(64, a)}`).join("")} />
          </g>
          {SPOKES.map((a, i) => (
            <g key={a} transform={`translate(${on(64, a)})`}>
              <path d="M-7 3h14v5a7 6 0 0 1-14 0Z" className={s.cabin} data-n={i % 3} />
              <circle r={2.6} className={s.bulb} />
            </g>
          ))}
          <circle r={7} className={s.hub} />
        </g>
        <Tent x={-4} w={86} h={48} n={0} />
        <Tent x={196} w={62} h={34} n={1} />
        <Tent x={-150} w={92} h={52} n={2} />
        <Tent x={420} w={96} h={54} n={0} />
        <path d="M-300 210V188Q-120 180 40 187T400 185T700 188V210Z" className={s.grass} />
      </svg>
      <svg className={b.roof}>
        <svg x="50%">
          <g className={s.lights}>
            <path d={`M-900 8${"q75 48 150 0".repeat(12)}`} className={s.wire} />
            {BULBS.map((lamp) => (
              <g key={lamp.key} transform={`translate(${lamp.x} ${lamp.y})`}>
                <circle cy={5} r={8.5} className={s.shine} data-n={lamp.n} />
                <circle cy={5} r={3.7} className={s.lamp} data-n={lamp.n} />
              </g>
            ))}
          </g>
        </svg>
      </svg>
    </span>
  );
}
