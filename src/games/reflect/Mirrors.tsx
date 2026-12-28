import { type CSSProperties } from "react";
import type { Mirror } from "./logic";
import s from "./Reflect.module.css";

const LINE: Record<Exclude<Mirror, "p">, string> = { v: "M50 -4V104", h: "M-4 50H104", d: "M-3 -3L103 103" };
const STAR = "M20 0Q22 17 40 20Q22 23 20 40Q18 23 0 20Q18 17 20 0Z";

/** What the shape is mirrored in: a beam of light across the board, or a dot it is turned round. */
export function Beam({ mirror, pulse }: { mirror: Mirror; pulse: { id: number; x: number; y: number } | null }) {
  const mid = pulse ? (pulse.x + pulse.y) / 2 : 0.5;
  const at = pulse && { left: `${(mirror === "h" ? pulse.x : mirror === "d" ? mid : 0.5) * 100}%`, top: `${(mirror === "v" ? pulse.y : mirror === "d" ? mid : 0.5) * 100}%` };
  return (
    <div className={s.beam} data-mirror={mirror} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={s.rays}>
        {mirror === "p" ? (
          <path d="M50 2V98" className={s.seam} />
        ) : (
          <>
            <path d={LINE[mirror]} className={s.flash} />
            <path d={LINE[mirror]} className={s.halo} />
            <path d={LINE[mirror]} className={s.glass} />
            <path d={LINE[mirror]} className={s.core} />
          </>
        )}
      </svg>
      {mirror === "p" ? (
        <svg viewBox="0 0 100 100" className={s.pivot}>
          <circle cx="50" cy="50" r="22" className={s.dotEdge} />
          <circle cx="50" cy="50" r="13" className={s.dot} />
          <g className={s.around}>
            <path d="M50 10A40 40 0 0 1 87 35" />
            <path d="M50 90A40 40 0 0 1 13 65" />
            <path d="M92 20L90 41L70 34Z M8 80L10 59L30 66Z" className={s.tip} />
          </g>
        </svg>
      ) : (
        <span className={s.run}>
          <svg viewBox="0 0 40 40" className={s.star}>
            <path d={STAR} />
          </svg>
        </span>
      )}
      {at && (
        <svg key={pulse!.id} viewBox="0 0 40 40" className={s.pulse} style={at as CSSProperties}>
          <circle cx="20" cy="20" r="15" />
          <path d={STAR} />
        </svg>
      )}
    </div>
  );
}

/** Three squares showing over and over what this mirror does. */
export function Demo({ mirror }: { mirror: Mirror }) {
  const blocks: [number, number][] = mirror === "d" ? [[1, 46], [1, 68], [23, 68]] : mirror === "h" ? [[13, 2], [13, 23], [34, 23]] : [[2, 13], [23, 13], [23, 34]];
  return (
    <svg viewBox="0 0 90 90" className={s.demo} data-mirror={mirror} aria-hidden>
      {mirror === "p" ? <circle cx="45" cy="45" r="5" className={s.demoDot} /> : <path d={mirror === "v" ? "M45 2V88" : mirror === "h" ? "M2 45H88" : "M4 4L86 86"} className={s.demoLine} />}
      {(["from", "to"] as const).map((side) => (
        <g key={side} className={side === "from" ? s.demoFrom : s.demoTo}>
          {blocks.map(([x, y]) => (
            <rect key={`${x},${y}`} x={x} y={y} width="19" height="19" rx="5" />
          ))}
        </g>
      ))}
    </svg>
  );
}
