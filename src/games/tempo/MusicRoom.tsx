import type { CSSProperties } from "react";
import b from "@/games/kit/Backdrop.module.css";
import s from "./Tempo.module.css";

/** The black keys of an octave stand after these white ones. */
const SHARPS = [0, 1, 3, 4, 5];
const OCTAVES = [-3, -2, -1, 0, 1, 2, 3, 4];
const KEY = 18;

/** Notes in the pattern on the wall. */
const NOTES = Array.from({ length: 11 }, (_, col) => col - 3).flatMap((col) => [0, 1, 2, 3, 4, 5, 6].map((row) => ({ x: col * 62 + (row % 2) * 31, y: -232 + row * 52, two: (col + row) % 3 === 0, key: `${col} ${row}` })));

/** The room the metronome ticks in: papered walls, a window onto the evening, and the piano it stands on. */
export function MusicRoom() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        {NOTES.map((n) => (
          <path key={n.key} d={n.two ? "M0 0a4.5 3.5 0 1 0 .1 0ZM4-1V-18L18-21V-4M14 0a4.5 3.5 0 1 0 .1 0Z" : "M0 0a4.5 3.5 0 1 0 .1 0ZM4-1V-20q9 3 7 12"} transform={`translate(${n.x} ${n.y})`} className={s.paper} />
        ))}
        {/* The piano: the lid the metronome stands on, its front, and the keys. */}
        <rect x={-320} y={128} width={1040} height={26} className={s.top} />
        <rect x={-320} y={150} width={1040} height={60} className={s.front} />
        <rect x={-320} y={150} width={1040} height={2.5} className={s.lip} />
        <rect x={-320} y={165} width={1040} height={46} className={s.felt} />
        {OCTAVES.flatMap((o) => Array.from({ length: 7 }, (_, i) => <rect key={`${o}-${i}`} x={(o * 7 + i) * KEY + 0.8} y={168.5} width={KEY - 1.6} height={54} rx={2.5} className={s.white} style={{ "--late": `${(o * 7 + i) * 22}ms` } as CSSProperties} />))}
        {OCTAVES.flatMap((o) => SHARPS.map((i) => <rect key={`${o}-${i}`} x={(o * 7 + i + 1) * KEY - 5.5} y={166.5} width={11} height={21} rx={2.2} className={s.sharp} />))}
      </svg>
    </span>
  );
}
