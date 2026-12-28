import s from "./Coil.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

interface Leaf {
  /** Where the stalk comes from, which way it points (0 = right, 90 = down) and how long the leaf is. */
  x: number;
  y: number;
  turn: number;
  long: number;
  /** 0 = broad and whole, 1 = a palm. */
  palm: 0 | 1;
  tone: number;
}

/** A broad leaf along +x with a cut now and then, split down the middle: the whole of it, its lit half and its veins. */
function broad(long: number) {
  const wide = long * 0.29;
  const half = (side: 1 | -1) => {
    let d = "";
    const n = 6;
    for (let i = 1; i <= n; i++) {
      const at = i / n;
      const bulge = (t: number) => Math.sin(Math.PI * t ** 0.8) * wide * (t < 0.96 ? 1 : 0);
      const mid = (i - 0.5) / n;
      d += `Q${r1(long * (mid + 0.05))} ${r1(side * bulge(mid) * 1.32)} ${r1(long * at)} ${r1(side * bulge(at))}`;
      if (i < n && i > 1) d += `L${r1(long * (at - 0.045))} ${r1(side * bulge(at) * 0.58)}L${r1(long * (at + 0.012))} ${r1(side * bulge(at) * 0.97)}`;
    }
    return d;
  };
  let veins = `M0 0H${r1(long * 0.95)}`;
  for (let i = 1; i < 6; i++) {
    const x = long * (i / 6 - 0.08);
    for (const side of [1, -1]) veins += `M${r1(x)} 0Q${r1(x + long * 0.07)} ${r1(side * wide * 0.4)} ${r1(x + long * 0.12)} ${r1(side * Math.sin(Math.PI * (i / 6) ** 0.8) * wide * 0.8)}`;
  }
  return { under: `M0 0${half(1)}Z`, lit: `M0 0${half(-1)}Z`, veins };
}

/** A palm leaf along +x: slim fingers on both sides of a stalk, with air between them. */
function palm(long: number) {
  let under = "";
  let lit = "";
  const n = 14;
  for (let i = 0; i < n; i++) {
    const at = 0.1 + (i / (n - 1)) * 0.88;
    const x = long * at;
    const reach = long * (0.16 + 0.32 * Math.sin(Math.PI * Math.min(1, at * 0.86 + 0.12)));
    for (const side of [1, -1]) {
      const tipX = x + reach * 0.78;
      const tipY = side * reach * (1.02 - at * 0.55);
      // Both edges bend outward from the straight line between the stalk and the tip.
      const mx = x + reach * 0.3;
      const my = tipY * 0.6;
      const fat = long * 0.036;
      const finger = `M${r1(x)} 0Q${r1(mx - fat)} ${r1(my + side * fat * 0.7)} ${r1(tipX)} ${r1(tipY)}Q${r1(mx + fat)} ${r1(my - side * fat * 0.7)} ${r1(x)} 0Z`;
      if (side > 0) under += finger;
      else lit += finger;
    }
  }
  return { under, lit, veins: `M0 0H${long}` };
}

/** Shade, light and vein of each kind of leaf. */
const TONES = [
  ["#5a2fd0", "#7c4df0", "#a988ff"],
  ["#0f7f8c", "#17a9a4", "#6fe3d0"],
  ["#148a58", "#25b56c", "#86ecac"],
  ["#a52a9c", "#d048c0", "#ff9ae6"],
] as const;

type Flower = readonly [number, number, number, string, string];
const PINK = ["#ff6fb4", "#ffb3d8"] as const;
const CORAL = ["#ff8a4e", "#ffc39a"] as const;
const ROSE = ["#ff6f8a", "#ffb0be"] as const;
/** Growing in from the edge of the screen, at x = 0. */
const LEFT: Leaf[] = [
  { x: -29, y: 8, turn: 12, long: 66, palm: 1, tone: 0 },
  { x: -31, y: 58, turn: -10, long: 74, palm: 0, tone: 0 },
  { x: -25, y: 108, turn: -46, long: 66, palm: 1, tone: 0 },
  { x: -17, y: -12, turn: 38, long: 60, palm: 0, tone: 1 },
  { x: -25, y: 86, turn: -22, long: 64, palm: 1, tone: 2 },
  { x: -19, y: 34, turn: 8, long: 58, palm: 0, tone: 3 },
  { x: 15, y: -14, turn: 62, long: 44, palm: 1, tone: 2 },
  { x: 1, y: 116, turn: -58, long: 58, palm: 0, tone: 1 },
  { x: 30, y: 114, turn: -74, long: 38, palm: 1, tone: 3 },
];
/** The same, for the other edge: turned round and with other leaves. */
const RIGHT: Leaf[] = [
  { x: -31, y: 4, turn: 16, long: 72, palm: 0, tone: 0 },
  { x: -29, y: 52, turn: -6, long: 68, palm: 1, tone: 0 },
  { x: -23, y: 110, turn: -42, long: 70, palm: 0, tone: 0 },
  { x: -19, y: -10, turn: 34, long: 62, palm: 1, tone: 2 },
  { x: -25, y: 82, turn: -16, long: 62, palm: 0, tone: 1 },
  { x: -21, y: 28, turn: 6, long: 58, palm: 1, tone: 3 },
  { x: 17, y: -14, turn: 64, long: 42, palm: 0, tone: 1 },
  { x: -1, y: 116, turn: -60, long: 60, palm: 1, tone: 2 },
  { x: 31, y: 114, turn: -76, long: 36, palm: 0, tone: 3 },
];
/** Growing up from behind the board, whose edge lies at y = 0. */
const ABOVE: Leaf[] = [
  { x: 14, y: 8, turn: -118, long: 36, palm: 1, tone: 0 },
  { x: 38, y: 9, turn: -99, long: 38, palm: 0, tone: 0 },
  { x: 64, y: 9, turn: -80, long: 38, palm: 1, tone: 0 },
  { x: 88, y: 8, turn: -62, long: 36, palm: 0, tone: 0 },
  { x: 7, y: 8, turn: -128, long: 27, palm: 0, tone: 1 },
  { x: 27, y: 8, turn: -106, long: 31, palm: 1, tone: 2 },
  { x: 50, y: 8, turn: -88, long: 27, palm: 0, tone: 3 },
  { x: 74, y: 8, turn: -72, long: 31, palm: 1, tone: 2 },
  { x: 94, y: 8, turn: -50, long: 27, palm: 0, tone: 1 },
  { x: 40, y: 7, turn: -112, long: 18, palm: 0, tone: 1 },
  { x: 63, y: 7, turn: -66, long: 18, palm: 0, tone: 3 },
];
/** Shorter: the hint stands right below them. */
const BELOW: Leaf[] = ABOVE.map((l) => ({ ...l, x: 100 - l.x, turn: -180 - l.turn, long: l.long * 0.76, tone: [0, 3, 2, 1][l.tone]!, palm: l.tone === 0 ? l.palm : ((1 - l.palm) as 0 | 1) }));

function Plants({ leaves, flowers }: { leaves: Leaf[]; flowers: Flower[] }) {
  return (
    <>
      {leaves.map((l, i) => {
        const art = l.palm ? palm(l.long) : broad(l.long);
        return (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.turn})`}>
            <path d={art.under} fill={TONES[l.tone]![0]} />
            <path d={art.lit} fill={TONES[l.tone]![1]} />
            <path d={art.veins} fill="none" stroke={TONES[l.tone]![2]} strokeWidth={l.long * (l.palm ? 0.021 : 0.011)} strokeLinecap="round" opacity="0.8" />
          </g>
        );
      })}
      {flowers.map(([x, y, r, color, light]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`rotate(${i * 72 + x})`}>
              <ellipse cx={0} cy={-r * 0.62} rx={r * 0.44} ry={r * 0.62} fill={color} />
              <ellipse cx={-r * 0.08} cy={-r * 0.78} rx={r * 0.2} ry={r * 0.36} fill={light} />
            </g>
          ))}
          <circle r={r * 0.27} fill="#ffcf3e" />
          <circle cx={-r * 0.07} cy={-r * 0.08} r={r * 0.12} fill="#fff3c0" />
        </g>
      ))}
    </>
  );
}

/**
 * Plants along one edge of the board, 100 units for the width of it. Where the room beside the board is low they are drawn smaller,
 * and the same plants stand on either side so that the row still reaches from edge to edge.
 */
function Fringe({ side, ...plants }: { side: string } & Parameters<typeof Plants>[0]) {
  return (
    <div className={`${s.fringe} ${side}`} aria-hidden>
      <svg viewBox="0 0 300 10" preserveAspectRatio="xMidYMax slice">
        {[0, 100, 200].map((x) => (
          <g key={x} className={x === 100 ? undefined : s.beside} transform={`translate(${x} 0)`}>
            <Plants {...plants} />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * The jungle round the board. On a computer it grows in from both edges of the screen, however wide that is: one picture for each edge,
 * 100 units tall. On a phone it looks out from behind the board, above and below: two pictures as wide as the board, 100 units.
 */
export function Jungle() {
  return (
    <>
      <svg className={`${s.leaves} ${s.left}`} viewBox="0 0 100 100" aria-hidden>
        <Plants leaves={LEFT} flowers={[[36, 86, 6.4, ...PINK], [22, 16, 5, ...CORAL], [5, 66, 4.6, ...ROSE]]} />
      </svg>
      <svg className={`${s.leaves} ${s.right}`} viewBox="0 0 100 100" aria-hidden>
        <Plants leaves={RIGHT} flowers={[[36, 20, 6, ...PINK], [25, 80, 5.2, ...CORAL], [6, 46, 4.8, ...ROSE]]} />
      </svg>
      <Fringe side={s.above!} leaves={ABOVE} flowers={[[18, -6, 3.6, ...PINK], [57, -9, 3.2, ...CORAL], [84, -4, 3.4, ...ROSE]]} />
      <Fringe side={s.below!} leaves={BELOW} flowers={[[24, -4, 3.2, ...CORAL], [66, -6, 3.4, ...PINK], [90, -2.6, 2.8, ...ROSE]]} />
    </>
  );
}
