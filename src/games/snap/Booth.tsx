import s from "./Snap.module.css";

/*
 * The shooting gallery at the fair: a striped awning, a string of flags, curtains at the sides and painted waves along the counter. It
 * lies still and is painted in the colours of the room; red and white belong to the targets alone. In units of a square in the middle of
 * the edge each part belongs to, on to both sides for as far as the screen is wide.
 */
const STRIPES = Array.from({ length: 65 }, (_, i) => i - 32);
const FLAGS = ["#ffc04a", "#3fd6a0", "#b48aff", "#ff8fc4"] as const;

/** Waves cut out of wood: a crest every 46. */
const crests = (y: number, shift: number) => `M${-1100 + shift} ${y}${"q23 27 46 0".repeat(50)}`;

/** Flags along a rope that sags between two pegs, one length every 260. */
function Bunting() {
  const flags = [];
  let rope = "";
  for (let n = -3; n <= 3; n++) {
    const from = 50 + n * 260 - 130;
    rope += `M${from} 0Q${from + 130} 74 ${from + 260} 0`;
    for (let i = 0; i < 9; i++) {
      const at = (i + 0.5) / 9;
      const y = 4 * 37 * at * (1 - at);
      const turn = Math.atan2(4 * 37 * (1 - 2 * at), 260) * (180 / Math.PI);
      flags.push(<path key={`${n}-${i}`} d="M-10.5 -1H10.5L0 23Z" fill={FLAGS[(i + n * 9 + 36) % 4]} transform={`translate(${from + at * 260} ${y}) rotate(${turn})`} />);
    }
  }
  return (
    <>
      {flags}
      <path d={rope} fill="none" stroke="#e6f7ff" strokeWidth="1.6" />
    </>
  );
}

function Drape({ className }: { className: string }) {
  return (
    <svg className={`${s.drape} ${className}`} viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden>
      {["#0c62ae", "#1787d2", "#39aeea", "#1a8cd6", "#0e6ab8", "#2a9fe2"].map((color, i) => (
        <path key={i} d={`M${i * 3.2} 0Q${i * 3.2 + 1} 40 ${i * 2.7} 70T${i * 2.9} 100H${i * 2.9 + 3.4}Q${i * 2.7 + 2} 84 ${i * 2.7 + 3.2} 70T${i * 3.2 + 3.7} 0Z`} fill={color} />
      ))}
    </svg>
  );
}

export function Booth() {
  return (
    <>
      <svg className={s.wall} viewBox="0 0 100 100" aria-hidden>
        {/* The back wall: broad boards, and stars cut out of them. */}
        {STRIPES.filter((i) => i % 2 === 0).map((i) => (
          <rect key={i} x={50 + i * 17 - 8.5} y="0" width="17" height="100" fill="#4cc4f4" opacity="0.13" />
        ))}
      </svg>
      <Drape className={s.west!} />
      <Drape className={s.east!} />
      <svg className={s.waves} viewBox="0 0 100 100" aria-hidden>
        {([[26, 0, "#1874c2", "#3f9fe4"], [50, 23, "#2492da", "#5fbcf4"], [74, 8, "#3fb0ee", "#93dcff"]] as const).map(([y, shift, color, rim]) => (
          <g key={y}>
            <path d={`${crests(y, shift)}V130H-1100Z`} fill={color} />
            <path d={crests(y, shift)} fill="none" stroke={rim} strokeWidth="3.4" strokeLinejoin="round" />
          </g>
        ))}
      </svg>
      <svg className={s.bunting} viewBox="0 0 100 100" aria-hidden>
        <Bunting />
      </svg>
      <svg className={s.awning} viewBox="0 0 100 100" aria-hidden>
        {STRIPES.map((i) => (
          <g key={i} transform={`translate(${50 + i * 40} 0)`}>
            <path d="M-20 -2H20V72A20 24 0 0 1 -20 72Z" fill="#0a5590" transform="translate(0 6)" />
            <path d="M-20 -2H20V72A20 24 0 0 1 -20 72Z" fill={i % 2 ? "#1c8fdc" : "#a9e4ff"} />
            <path d="M-20 58H20V72A20 24 0 0 1 -20 72Z" fill={i % 2 ? "#1479c4" : "#7fd0f8"} />
          </g>
        ))}
      </svg>
    </>
  );
}
