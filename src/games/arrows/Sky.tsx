import s from "./Arrows.module.css";

/*
 * The evening sky the arrows cross: banks of cloud below them, two balloons far off. It lies still, and the band where the arrows are is
 * the deepest colour, so they stand out. In units of a square in the middle of the edge it belongs to, on for as far as the board is wide.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A bank of cloud with its foot at y = 100: a row of domes, the same every time. */
function bank(seed: number, top: number, wave: number, size: number): string {
  let n = seed;
  const roll = (a: number, b: number) => {
    n = (n * 16807) % 2147483647;
    return a + (n / 2147483647) * (b - a);
  };
  let puffs = "";
  let base = "M-260 101";
  for (let x = -260; x < 360; ) {
    const r = roll(size * 0.6, size * 1.2);
    const y = top + Math.sin(x / 47 + seed) * wave + roll(-3, 3) + r;
    puffs += `M${r1(x - r)} ${r1(y)}a${r1(r)} ${r1(r)} 0 1 1 ${r1(r * 2)} 0a${r1(r)} ${r1(r)} 0 1 1 ${r1(-r * 2)} 0Z`;
    base += `L${r1(x)} ${r1(y)}`;
    x += r * 1.1;
  }
  return `${puffs}${base}L360 101Z`;
}
const BANKS = [
  { d: bank(17, 34, 12, 17), color: "#f05a96" },
  { d: bank(5, 54, 9, 20), color: "#ff7fae" },
  { d: bank(29, 76, 5, 19), color: "#ffa6c9" },
];

function Balloon({ x, y, size, stripes: [a, b, c] }: { x: number; y: number; size: number; stripes: readonly [string, string, string] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      <path d="M-14 58L-8 82M14 58L8 82" stroke="#8a1c5c" strokeWidth="2" />
      <path d="M0 -50A44 44 0 0 1 44 -6C44 26 20 42 14 60H-14C-20 42 -44 26 -44 -6A44 44 0 0 1 0 -50Z" fill={a} />
      <path d="M0 -50C26 -50 30 -26 30 -6C30 26 14 42 10 60H-10C-14 42 -30 26 -30 -6C-30 -26 -26 -50 0 -50Z" fill={b} />
      <path d="M0 -50C10 -50 12 -26 12 -6C12 26 5 42 4 60H-4C-5 42 -12 26 -12 -6C-12 -26 -10 -50 0 -50Z" fill={a} />
      <path d="M44 -6C44 26 20 42 14 60H4C22 40 34 24 34 -6C34 -26 24 -42 6 -49.6A44 44 0 0 1 44 -6Z" fill={c} opacity="0.55" />
      <rect x="-11" y="81" width="22" height="16" rx="4" fill="#a8480e" />
      <rect x="-11" y="81" width="22" height="6" rx="3" fill="#ffb84a" />
    </g>
  );
}

export function Sky() {
  return (
    <>
      <svg className={s.balloons} viewBox="0 0 100 100" aria-hidden>
        <Balloon x={-36} y={35} size={38} stripes={["#8f56f0", "#ffc04a", "#4a1fae"]} />
        <Balloon x={134} y={27} size={27} stripes={["#f0567a", "#ffd9a0", "#9c1238"]} />
        <path d="M-20 26h0M6 60h0M34 18h0M72 30h0M96 58h0M118 14h0M-90 24h0M-96 88h0M186 62h0M176 12h0" stroke="#ffc6e6" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <svg className={s.clouds} viewBox="0 0 100 100" aria-hidden>
        {BANKS.map(({ d, color }) => (
          <path key={color} d={d} fill={color} />
        ))}
      </svg>
    </>
  );
}
