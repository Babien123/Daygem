import { type CSSProperties } from "react";
import { E, N, rotateBy, S, W } from "./logic";
import s from "./Pipes.module.css";

export type Kind = "source" | "outlet" | "pipe";

const ARMS = [N, E, S, W];
/** Where each arm leaves the tile (a little past the edge, so two tiles meet over the gap), and where a bend begins. */
const END: Record<number, string> = { [N]: "50 -4", [E]: "104 50", [S]: "50 104", [W]: "-4 50" };
const BEND: Record<number, string> = { [N]: "50 26", [E]: "74 50", [S]: "50 74", [W]: "26 50" };
const COLLAR: Record<number, string> = { [N]: "M50 1V11", [E]: "M99 50H89", [S]: "M50 99V89", [W]: "M1 50H11" };

/** The strokes of a piece, each drawn the way the water runs: in through `from`, out through the rest. */
function runs(mask: number, from: number, kind: Kind): { d: string; late: boolean }[] {
  const arms = ARMS.filter((a) => mask & a);
  if (kind === "pipe" && arms.length === 2) {
    const [a, b] = arms[1] === from ? [arms[1]!, arms[0]!] : [arms[0]!, arms[1]!];
    return [{ d: `M${END[a]}L${BEND[a]}Q50 50 ${BEND[b]}L${END[b]}`, late: false }];
  }
  return arms.map((a) => (a === from ? { d: `M${END[a]}L50 50`, late: false } : { d: `M50 50L${END[a]}`, late: kind !== "source" }));
}

/** One tile seen from above: a plate that turns with its pipe. Copper while it is dry, bright blue when water runs through it. */
export function Tile({ mask, turns, from, kind }: { mask: number; turns: number; from: number; kind: Kind }) {
  // The water comes in from a side of the board; the drawing is turned, so turn that side back.
  const parts = runs(mask, from && rotateBy(from, -turns), kind);
  const hub = kind === "pipe" && ARMS.filter((a) => mask & a).length > 2;
  return (
    <>
      <svg viewBox="0 0 100 100" className={s.svg} style={{ transform: `rotate(${turns * 90}deg)` } as CSSProperties} aria-hidden>
        <rect x="1" y="1" width="98" height="98" rx="17" className={s.plate} />
        <rect x="1" y="1" width="98" height="98" rx="17" className={s.plateOn} />
        {[s.edge, s.pipe, s.glint].map((c) => parts.map((r) => <path key={c + r.d} d={r.d} className={c} />))}
        {hub && <circle cx="50" cy="50" r="19" className={s.hub} />}
        {[s.wetEdge, s.wet, s.core].map((c) =>
          parts.map((r) => <path key={c + r.d} d={r.d} pathLength={1} className={`${s.water} ${c}`} data-late={r.late || undefined} />),
        )}
        {hub && <circle cx="50" cy="50" r="19" className={s.hubOn} />}
        {ARMS.filter((a) => mask & a).map((a) => (
          <g key={a}>
            <path d={COLLAR[a]} className={s.collarEdge} />
            <path d={COLLAR[a]} className={s.collar} />
          </g>
        ))}
        {kind === "outlet" && (
          <g>
            <circle cx="50" cy="50" r="28" className={s.rim} />
            <circle cx="50" cy="50" r="17" className={s.hole} />
            <g className={s.lit}>
              <circle cx="50" cy="50" r="28" className={s.rimOn} />
              <circle cx="50" cy="50" r="18" className={s.pool} />
              <path d="M50 35Q51.5 48.5 65 50Q51.5 51.5 50 65Q48.5 51.5 35 50Q48.5 48.5 50 35Z" className={s.star} />
            </g>
          </g>
        )}
      </svg>
      {kind === "outlet" && (
        <span className={s.spray} aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <i key={i} style={{ "--a": `${i * 60 + 15}deg` } as CSSProperties} />
          ))}
        </span>
      )}
      {kind === "source" && (
        <svg viewBox="0 0 100 100" className={s.source} aria-hidden>
          <circle cx="50" cy="50" r="33" className={s.halo} />
          <circle cx="50" cy="50" r="32" className={s.tankEdge} />
          <circle cx="50" cy="50" r="28" className={s.tank} />
          <path d="M50 30C41 42 37.5 48 37.5 54.5a12.5 12.5 0 0 0 25 0C62.5 48 59 42 50 30Z" className={s.drop} />
        </svg>
      )}
    </>
  );
}

/** Paint for all tiles, once per board. */
export function TilePaint() {
  return (
    <svg width="0" height="0" className={s.defs} aria-hidden>
      <defs>
        <radialGradient id="pipes-plate" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0" stopColor="#5d9bff" />
          <stop offset="1" stopColor="#2c63ea" />
        </radialGradient>
        <radialGradient id="pipes-on" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0" stopColor="#3f8dff" />
          <stop offset="1" stopColor="#1d53dc" />
        </radialGradient>
        <radialGradient id="pipes-bad" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0" stopColor="#ff86b6" />
          <stop offset="1" stopColor="#d5347f" />
        </radialGradient>
        <radialGradient id="pipes-pool" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#74e4ff" />
          <stop offset="0.5" stopColor="#4fd9fb" />
          <stop offset="1" stopColor="#14b4ea" />
        </radialGradient>
        <radialGradient id="pipes-tank" cx="0.36" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#7ce5ff" />
          <stop offset="0.4" stopColor="#34d8f8" />
          <stop offset="1" stopColor="#0a8fd6" />
        </radialGradient>
      </defs>
    </svg>
  );
}
