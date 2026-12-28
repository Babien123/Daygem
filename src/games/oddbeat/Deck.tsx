import b from "@/games/kit/Backdrop.module.css";
import s from "./OddBeat.module.css";

/** The round start button of a record player. */
function Start({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy={2.5} r={r} className={s.under} />
      <circle r={r} className={s.key} />
      <circle r={r * 0.7} className={s.keyRing} />
      <path d={`M${-r * 0.4} ${-r * 0.3}V${r * 0.3}L${r * 0.08} 0ZM${r * 0.2} ${-r * 0.28}V${r * 0.28}M${r * 0.44} ${-r * 0.28}V${r * 0.28}`} className={s.sign} />
    </g>
  );
}

/** The two speeds a record can turn at: the first one is on. */
function Speeds({ x, y, stand = false }: { x: number; y: number; stand?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {["33", "45"].map((n, i) => (
        <g key={n} transform={`translate(${stand ? 0 : i * 34} ${stand ? i * 26 : 0})`}>
          <rect x={-14} y={-8} width={28} height={19} rx={5.5} className={s.under} />
          <rect x={-14} y={-10} width={28} height={19} rx={5.5} className={s.key} data-on={i === 0 || undefined} />
          <text y={3.6} className={s.speed}>
            {n}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The slider for the tempo, `turn` 90 when it stands up. */
function Fader({ x, y, length, turn = 0 }: { x: number; y: number; length: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={Array.from({ length: 9 }, (_, i) => `M${(i / 8 - 0.5) * length} ${i % 4 ? -11 : -15}V${i % 4 ? 11 : 15}`).join("")} className={s.mark} />
      <rect x={-length / 2 - 4} y={-3} width={length + 8} height={6} rx={3} className={s.slot} />
      <rect x={-6} y={-12} width={12} height={28} rx={4} className={s.under} />
      <rect x={-6} y={-14} width={12} height={28} rx={4} className={s.cap} />
      <path d="M0-10V10" className={s.capLine} />
    </g>
  );
}

/** The record player itself: its plate, a screw in every corner, and the buttons, which sit where the record leaves room. */
export function Deck() {
  return (
    <span className={`${b.scene} ${s.deck}`} aria-hidden>
      <i className={s.plate}>
        <i />
        <i />
        <i />
        <i />
      </i>
      <svg className={`${b.ground} ${s.below}`} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <Start x={62} y={153} r={19} />
        <Speeds x={112} y={153} />
        <Fader x={300} y={153} length={96} />
      </svg>
      <svg className={`${b.ground} ${s.beside}`} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <Start x={-30} y={146} r={17} />
        <Speeds x={-30} y={74} stand />
        <Fader x={430} y={104} length={112} turn={90} />
      </svg>
    </span>
  );
}
