import s from "./Clash.module.css";

/*
 * A printer's workshop round the cards: big wooden letters on both sides, and the lamps they work by. It lies still. Everything in it is
 * violet, lilac or orchid: red, blue, green and yellow are the answers here and belong to the cards and the buttons alone. No letters lie
 * so that they spell anything. Letters and lamps are in units of a square in the corner they stand or hang in.
 */
const WOOD = [
  ["#8a5cf6", "#6a3ae0", "#c3a6ff", "#f0e8ff"],
  ["#b06cf2", "#8a44d8", "#dcb4ff", "#fbeaff"],
  ["#7a62f0", "#5a42d2", "#b3a4ff", "#ece8ff"],
  ["#c765e4", "#9f3fc4", "#eeb0ff", "#ffeafd"],
] as const;

/** One letter on its block. `size` is the side of the block, `turn` how it was put down. */
function Block({ x, y, size, turn, wood, letter }: { x: number; y: number; size: number; turn: number; wood: number; letter: string }) {
  const [face, side, rim, ink] = WOOD[wood % 4]!;
  const r = size / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x={-r} y={-r + size * 0.09} width={size} height={size} rx={size * 0.16} fill={side} />
      <rect x={-r} y={-r} width={size} height={size} rx={size * 0.16} fill={face} />
      <rect x={-r + size * 0.06} y={-r + size * 0.06} width={size * 0.88} height={size * 0.88} rx={size * 0.12} fill="none" stroke={rim} strokeWidth={size * 0.028} opacity="0.75" />
      <text y={size * 0.255} textAnchor="middle" fontSize={size * 0.74} fontWeight="850" fill={ink} style={{ fontFamily: "var(--font-display)" }}>
        {letter}
      </text>
    </g>
  );
}

const LEFT = [
  { x: 17, y: 83, size: 29, turn: -4, wood: 0, letter: "K" },
  { x: 47, y: 86, size: 24, turn: 5, wood: 1, letter: "?" },
  { x: 73, y: 90, size: 17, turn: -9, wood: 2, letter: "M" },
  { x: 24, y: 54, size: 25, turn: 7, wood: 3, letter: "&" },
  { x: 13, y: 28, size: 19, turn: -8, wood: 2, letter: "R" },
  { x: 47, y: 62, size: 15, turn: -12, wood: 0, letter: "V" },
] as const;
const RIGHT = [
  { x: 17, y: 84, size: 28, turn: 5, wood: 3, letter: "A" },
  { x: 47, y: 87, size: 23, turn: -6, wood: 2, letter: "!" },
  { x: 72, y: 90, size: 17, turn: 8, wood: 0, letter: "S" },
  { x: 22, y: 55, size: 26, turn: -7, wood: 1, letter: "Q" },
  { x: 12, y: 28, size: 18, turn: 9, wood: 0, letter: "H" },
  { x: 46, y: 63, size: 15, turn: 11, wood: 3, letter: "Z" },
] as const;

const Lamp = ({ x, long }: { x: number; long: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d={`M-6 ${long + 7}L-34 130H34L6 ${long + 7}Z`} fill="#f2ddff" opacity="0.13" />
    <path d={`M0 -4V${long}`} stroke="#5b2fc4" strokeWidth="1.1" />
    <path d={`M-9 ${long + 8}Q-8 ${long} 0 ${long - 1}Q8 ${long} 9 ${long + 8}Z`} fill="#7d3fe0" />
    <path d={`M-9 ${long + 8}Q-8 ${long} 0 ${long - 1}Q-3.4 ${long + 1.4} -3.8 ${long + 8}Z`} fill="#b487ff" />
    <ellipse cy={long + 8} rx="9" ry="1.8" fill="#f6e6ff" />
  </g>
);

export function Workshop() {
  return (
    <>
      <svg className={s.light} viewBox="0 0 100 100" aria-hidden>
        <path d="M-300 30H400M-300 62H400" stroke="#d9b8ff" strokeWidth="0.7" opacity="0.28" />
      </svg>
      <svg className={`${s.lamp} ${s.west}`} viewBox="0 0 100 100" aria-hidden>
        <Lamp x={44} long={9} />
      </svg>
      <svg className={`${s.lamp} ${s.east}`} viewBox="0 0 100 100" aria-hidden>
        <Lamp x={56} long={9} />
      </svg>
      {([[LEFT, s.west], [RIGHT, s.east]] as const).map(([blocks, side]) => (
        <svg key={side} className={`${s.type} ${side}`} viewBox="0 0 100 100" aria-hidden>
          {blocks.map(({ x, ...block }) => (
            <Block key={block.letter} {...block} x={side === s.east ? 100 - x : x} />
          ))}
        </svg>
      ))}
    </>
  );
}
