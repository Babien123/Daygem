import b from "@/games/kit/Backdrop.module.css";
import { createRng } from "@/platform/rng";
import s from "./DeadOn.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A blade of seaweed that sways as it grows. */
const blade = (x: number, h: number, bend: number) => `M${x - 4} 200C${x - 8} ${200 - h * 0.35} ${x + bend} ${200 - h * 0.6} ${x + bend * 0.3} ${200 - h}C${x + bend + 7} ${200 - h * 0.6} ${x + 1} ${200 - h * 0.35} ${x + 5} 200Z`;
const WEED = [[8, 92, 16], [22, 66, -14], [36, 110, 12], [350, 104, -16], [366, 74, 14], [382, 120, -12], [396, 60, 10], [-46, 118, 14], [-28, 80, -12], [-96, 96, 14], [440, 90, -14], [458, 124, 12], [512, 84, 12]]
  .map(([x, h, bend]) => blade(x!, h!, bend!))
  .join("");

/** A branching coral: a stem that splits in two, and those in two again. */
function branch(x: number, y: number, len: number, deg: number, left: number): string {
  const a = (deg * Math.PI) / 180;
  const nx = x + Math.cos(a) * len;
  const ny = y + Math.sin(a) * len;
  const own = `M${r1(x)} ${r1(y)}L${r1(nx)} ${r1(ny)}`;
  return left ? own + branch(nx, ny, len * 0.76, deg - 27, left - 1) + branch(nx, ny, len * 0.7, deg + 25, left - 1) : own;
}
const CORAL = branch(0, 0, 17, -90, 3);

const FISH = "M0 0C9-12 27-12 37-2Q43-9 50-10Q46 0 50 10Q43 9 37 2C27 12 9 12 0 0Z";
const BUBBLES = (() => {
  const rng = createRng("bubbles");
  return Array.from({ length: 26 }, (_, i) => ({ x: r1(-60 + i * 20 + rng.range(-8, 8)), y: r1(rng.range(-150, 150)), r: r1(rng.range(1.6, 5.5)) }));
})();

/** Down on the reef, where the light comes in from above: seaweed, coral, a few fish and the bubbles they leave. */
export function Reef() {
  return (
    <span className={b.scene} aria-hidden>
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" className={b.all}>
        <path d="M118-40L-40 420H70ZM150-40L104 420h84ZM214-40L236 420h96ZM262-40L390 420H520Z" className={s.ray} />
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <path d="M-320 210V150Q-210 110-110 146T90 152T300 140T520 148T720 132V210Z" className={s.rockFar} />
        <path d={WEED} className={s.weed} />
        <path d="M-320 210V182Q-120 158 40 180T330 176T720 178V210Z" className={s.rock} />
        {([[74, 184, 1.05, 0], [318, 184, 1.2, 1], [-66, 182, 1.2, 1], [478, 182, 1.1, 0], [118, 187, 0.66, 2], [276, 188, 0.7, 2]] as const).map(([x, y, size, n]) => (
          <path key={x} d={CORAL} transform={`translate(${x} ${y}) scale(${size})`} className={s.coral} data-n={n} />
        ))}
        <path d="M-320 210V190Q-60 178 160 188T470 184T720 190V210Z" className={s.sand} />
        {([[20, -26, 0.8, 1], [58, -6, 0.5, 1], [352, 22, -0.72, 0], [330, 48, -0.46, 0], [-54, 30, 0.8, 0], [462, -10, -0.8, 1]] as const).map(([x, y, size, n]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${size} ${Math.abs(size)})`} className={s.fish} data-n={n}>
            <path d={FISH} />
            <circle cx={9} cy={-2} r={2} fill="#fff" />
          </g>
        ))}
        {BUBBLES.map((o, i) => (
          <circle key={o.x} cx={o.x} cy={o.y} r={o.r} className={s.bubble} data-n={i % 3} />
        ))}
      </svg>
    </span>
  );
}
