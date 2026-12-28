import s from "./Scene.module.css";

/** A small repeatable random, so the same trees stand in the same places every time. */
function dice(seed: number) {
  let x = seed;
  return (from: number, to: number) => {
    x = (x * 16807) % 2147483647;
    return from + (x / 2147483647) * (to - from);
  };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The ground line of a hill at x: two slow waves on top of each other. */
const ground = (x: number, base: number, swell: number, phase: number) => base + Math.sin(x / 58 + phase) * swell + Math.sin(x / 23 + phase * 2.3) * swell * 0.28;

function hill(base: number, swell: number, phase: number): string {
  let d = `M-20 240 L-20 ${r1(ground(-20, base, swell, phase))}`;
  for (let x = -10; x <= 420; x += 10) d += ` L${x} ${r1(ground(x, base, swell, phase))}`;
  return `${d} L420 240 Z`;
}

function pines(base: number, swell: number, phase: number, seed: number, tall: number): string {
  const roll = dice(seed);
  let d = hill(base, swell, phase);
  for (let x = roll(-14, -4); x < 416; x += roll(9, 30)) {
    const h = roll(tall * 0.5, tall);
    const w = h * 0.24;
    const y = ground(x, base, swell, phase) + 4;
    // Three skirts, each one narrower and higher.
    for (const [from, to, wide] of [[0, 0.52, 1], [0.28, 0.76, 0.78], [0.54, 1, 0.52]] as const)
      d += ` M${r1(x - w * wide)} ${r1(y - h * from)} L${r1(x)} ${r1(y - h * to)} L${r1(x + w * wide)} ${r1(y - h * from)} Z`;
  }
  return d;
}

function peaks(base: number, seed: number, high: number): string {
  const roll = dice(seed);
  let d = `M-30 240 L-30 ${base}`;
  for (let x = -30; x < 430; ) {
    const step = roll(34, 74);
    d += ` L${r1(x + step * 0.5)} ${r1(base - roll(high * 0.45, high))} L${r1(x + step)} ${r1(base - roll(0, high * 0.2))}`;
    x += step;
  }
  return `${d} L440 240 Z`;
}

function skyline(base: number, seed: number, high: number): { d: string; lit: [number, number][] } {
  const roll = dice(seed);
  const lit: [number, number][] = [];
  let d = "";
  for (let x = -8; x < 410; ) {
    const w = roll(18, 40);
    const h = roll(high * 0.35, high);
    d += ` M${r1(x)} 240 L${r1(x)} ${r1(base - h)} L${r1(x + w)} ${r1(base - h)} L${r1(x + w)} 240 Z`;
    for (let wx = x + 5; wx < x + w - 5; wx += 7) for (let wy = base - h + 7; wy < base + 30; wy += 10) if (roll(0, 1) > 0.66) lit.push([r1(wx), r1(wy)]);
    x += w + roll(-2, 5);
  }
  return { d, lit };
}

function waves(base: number, high: number, phase: number): string {
  let d = `M-60 240 L-60 ${base}`;
  for (let x = -60; x < 460; x += 40) d += ` q10 ${-high} 20 ${-high * 0.2} t20 ${high * 0.2}`;
  return `${d} L480 240 Z`.replace("M-60", `M${-60 + phase}`).replace(`L-60 ${base}`, `L${-60 + phase} ${base}`);
}

const CITY = [skyline(196, 91, 92), skyline(212, 37, 70)] as const;
const LAYERS = {
  hills: [hill(150, 14, 0.4), hill(178, 11, 2.1), hill(206, 7, 4)],
  pines: [pines(158, 12, 0.7, 11, 40), pines(182, 10, 2.4, 77, 62), hill(218, 6, 4)],
  peaks: [peaks(176, 19, 92), peaks(196, 5, 62), peaks(218, 43, 30)],
  city: [CITY[0].d, CITY[1].d],
  waves: [waves(168, 14, 0), waves(188, 13, 14), waves(208, 12, 26)],
} as const;
export type SceneKind = keyof typeof LAYERS;

/**
 * A horizon for a board that would otherwise be empty: hills, pines, peaks, a city or the sea, in the room's own
 * colours, at the bottom edge behind everything else. Put it first in a `.stage`. The layers drift a little
 * against each other; they stand still when the player has asked for less motion.
 */
export function Scene({ kind, className }: { kind: SceneKind; className?: string }) {
  // A picture for each row, not rows in one picture: what moves inside an SVG is drawn again every frame.
  return (
    <span className={`${s.scene} ${className ?? ""}`} aria-hidden>
      {LAYERS[kind].map((d, i) => (
        <svg key={i} className={s.row} viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" data-depth={i} data-water={kind === "waves" || undefined}>
          <path className={s.layer} data-depth={i} d={d} />
          {/* The windows belong to their own row: the houses in front hide them, and they move along. */}
          {kind === "city" && CITY[i]?.lit.map(([x, y]) => <rect key={`${x}-${y}`} className={s.window} x={x} y={y} width="3" height="4.5" rx="0.6" />)}
        </svg>
      ))}
    </span>
  );
}
