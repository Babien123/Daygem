import s from "./Twins.module.css";

/*
 * The stage the cards are shown on: velvet on both sides, a valance with a gold fringe, boards and footlights. Everything lies still.
 * The curtains hang from the corners however wide the screen is; the rest is drawn in units of a square in the middle of its edge.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;
const FOLDS = ["#c22a78", "#e2468f", "#f76fae", "#dc3f8a", "#b32269", "#e85298", "#ff86bd"] as const;

/** Velvet gathered by a cord: 0..56 wide at the top, 100 tall, hanging from the left edge. */
function Curtain({ className }: { className: string }) {
  const n = FOLDS.length;
  // Where the edge of fold k is at the top, by the cord, and at the floor.
  const edge = (k: number) => [(k / n) * 56, (k / n) * 23 - 1, (k / n) * 37] as const;
  return (
    <svg className={`${s.curtain} ${className}`} viewBox="0 0 56 100" preserveAspectRatio="none" aria-hidden>
      {FOLDS.map((color, i) => {
        const [a0, a1, a2] = edge(i);
        const [b0, b1, b2] = edge(i + 1);
        return (
          <path
            key={i}
            d={`M${r1(a0)} -1C${r1(a0)} 36 ${r1(a1 + 3)} 44 ${r1(a1)} 62C${r1(a1)} 74 ${r1(a2)} 80 ${r1(a2)} 101H${r1(b2 + 0.3)}C${r1(b2 + 0.3)} 80 ${r1(b1 + 0.3)} 74 ${r1(b1 + 0.3)} 62C${r1(b1 + 3.3)} 44 ${r1(b0 + 0.3)} 36 ${r1(b0 + 0.3)} -1Z`}
            fill={color}
          />
        );
      })}
      <path d="M-1 60.4Q12 66 23.6 60.6" fill="none" stroke="#a85a06" strokeWidth="3.4" strokeLinecap="round" transform="translate(0 0.9)" />
      <path d="M-1 60.4Q12 66 23.6 60.6" fill="none" stroke="#ffc23c" strokeWidth="3" strokeLinecap="round" />
      <path d="M21.4 61.6l-1.9 9.4h5.4l-1.5-9.4z" fill="#f09a1e" />
      <circle cx="22.4" cy="62" r="2.5" fill="#ffd976" />
    </svg>
  );
}

/** One swag of the valance is 32 wide, one footlight stands every 58. */
const SWAGS = Array.from({ length: 33 }, (_, i) => (i - 16) * 32 + 50);
const LAMPS = Array.from({ length: 37 }, (_, i) => (i - 18) * 58 + 50);

export function Theatre() {
  return (
    <>
      <svg className={s.floor} viewBox="0 0 100 100" aria-hidden>
        <path d="M-420 0H520V100H-420Z" fill="#c93b83" />
        <path d="M-420 0H520V5H-420Z" fill="#a92568" />
        {/* The boards run toward the back of the stage. */}
        <path d={Array.from({ length: 41 }, (_, i) => `M${r1(50 + (i - 20) * 26)} 5L${r1(50 + (i - 20) * 40)} 100`).join("")} stroke="#a92568" strokeWidth="1.4" fill="none" opacity="0.75" />
        <ellipse cx="50" cy="34" rx="150" ry="25" fill="#ff8cc4" opacity="0.6" />
        <ellipse cx="50" cy="33" rx="104" ry="15" fill="#ffb4d9" opacity="0.6" />
      </svg>
      <svg className={s.lamps} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d="M4 0L30 88H66L10 0Z" fill="#ffd1e8" opacity="0.13" />
        <path d="M96 0L70 88H34L90 0Z" fill="#ffd1e8" opacity="0.13" />
      </svg>
      <svg className={s.lights} viewBox="0 0 100 100" aria-hidden>
        {LAMPS.map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <circle cy="58" r="40" fill="#ffc23c" opacity="0.3" />
            <path d="M-25 104Q-25 46 0 46T25 104Z" fill="#8f1350" />
            <path d="M-17 104Q-17 58 0 58T17 104Z" fill="#ffc23c" />
            <path d="M-9 104Q-9 72 0 72T9 104Z" fill="#fff0c0" />
          </g>
        ))}
      </svg>
      <Curtain className={s.west!} />
      <Curtain className={s.east!} />
      <svg className={s.valance} viewBox="0 0 100 100" aria-hidden>
        {SWAGS.map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M-17 -2H17V30C12 62 -12 62 -17 30Z" fill="#a51d60" />
            <path d="M-17 -2H17V26C12 57 -12 57 -17 26Z" fill="#ffc23c" />
            <path d="M-17 -2H17V21C12 51 -12 51 -17 21Z" fill="#d43a84" />
            <path d="M-17 -2H17V13C12 40 -12 40 -17 13Z" fill="#f062a4" />
            <path d="M-17 -2H17V5C12 27 -12 27 -17 5Z" fill="#dc4a90" />
            <path d="M-17 -2H17V-1C12 14 -12 14 -17 -1Z" fill="#ff86bd" />
          </g>
        ))}
        {SWAGS.map((x) => (
          <g key={x} transform={`translate(${x + 16} 0)`}>
            <path d="M-4.4 -2H4.4L3 44Q0 50 -3 44Z" fill="#c22a78" />
            <path d="M-4.4 -2H0L-0.6 47Q-2 47 -3 44Z" fill="#f062a4" />
            <circle cy="47" r="4" fill="#ffd976" />
          </g>
        ))}
      </svg>
    </>
  );
}
