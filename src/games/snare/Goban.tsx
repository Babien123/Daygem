import type { Who } from "@/games/kit/DuelPieces";
import s from "./Snare.module.css";

/*
 * The wooden board and its stones. A square is U wide and its crossing lies in the middle of it.
 * Light parts are flat fills in SVG: phones that force dark pages leave those alone.
 */
export const U = 48;
const mid = (k: number) => k * U + U / 2;

/** `n` lines each way, cut into the wood. `open` = the sides where the board goes on (the little corners in the tips). */
export function Wood({ n, open = "" }: { n: number; open?: string }) {
  const size = n * U;
  const [from, to] = [mid(0), mid(n - 1)];
  const ends = (a: string, b: string) => [open.includes(a) ? 0 : from, open.includes(b) ? size : to] as const;
  const [left, right] = ends("l", "r");
  const [top, bottom] = ends("t", "b");
  const lines = Array.from({ length: n }, (_, k) => `M${left} ${mid(k)}H${right}M${mid(k)} ${top}V${bottom}`).join("");
  const grain = Array.from({ length: n * 3 }, (_, k) => {
    const y = (k + 0.4 + ((k * 7) % 5) * 0.12) * (U / 3);
    const w = 3 + ((k * 5) % 7);
    return `M0 ${y}C${size * 0.25} ${y - w} ${size * 0.45} ${y + w} ${size * 0.6} ${y}S${size * 0.9} ${y - w} ${size} ${y + w * 0.5}`;
  }).join("");
  const stars = n === 7 ? [[1, 1], [5, 1], [3, 3], [1, 5], [5, 5]] : [];
  return (
    <>
      <defs>
        <radialGradient id="snare-sheen">
          <stop offset="0" className={s.sheen} stopOpacity="0.75" />
          <stop offset="1" className={s.sheen} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={size} height={size} className={s.wood} />
      <circle cx={size * 0.3} cy={size * 0.16} r={size * 0.95} fill="url(#snare-sheen)" />
      <path d={grain} className={s.grain} />
      <path d={lines} transform="translate(1.5 2)" className={s.grooveLit} />
      <path d={lines} className={s.groove} />
      {stars.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={mid(x!)} cy={mid(y!)} r="5" className={s.star} />
      ))}
    </>
  );
}

/** A thick lens of a stone, lit from the upper left, in a U x U box. */
export function StoneShape({ side }: { side: Who }) {
  return (
    <g data-side={side} className={s.lens}>
      <ellipse cx="26" cy="33" rx="21" ry="17" className={s.shade} />
      <circle cx="24" cy="27.5" r="20.5" className={s.rim} />
      <circle cx="24" cy="23" r="20.5" className={s.body} />
      <circle cx="21.9" cy="20.9" r="17.5" className={s.lit} />
      <circle cx="19.8" cy="18.8" r="13.5" className={s.top} />
      <ellipse cx="15.5" cy="13.5" rx="6.4" ry="3.6" transform="rotate(-38 15.5 13.5)" className={s.gleam} />
    </g>
  );
}

export function Stone({ side }: { side: Who }) {
  return (
    <svg viewBox={`0 0 ${U} ${U}`} aria-hidden>
      <StoneShape side={side} />
    </svg>
  );
}

export interface Chain {
  side: Who;
  stones: number[];
  /** Free crossings left. */
  air: number;
}

/** What lies under the stones: a band that ties a chain together, and a glow round a chain that is running out of air. */
export function Chains({ chains, n }: { chains: Chain[]; n: number }) {
  return chains.map(({ side, stones, air }) => {
    const at = (i: number) => [mid(i % n), mid(Math.floor(i / n)) - 1] as const;
    const has = new Set(stones);
    const dots = stones.map((i) => `M${at(i).join(" ")}h.01`).join("");
    const ties = stones
      .flatMap((i) => [i % n < n - 1 && has.has(i + 1) ? i + 1 : -1, has.has(i + n) ? i + n : -1].filter((j) => j >= 0).map((j) => `M${at(i).join(" ")}L${at(j).join(" ")}`))
      .join("");
    return (
      <g key={Math.min(...stones)} data-side={side}>
        {air <= 2 && (
          <g className={s.glow} data-air={air}>
            <path d={dots + ties} className={s.halo} />
            <path d={dots + ties} className={s.ring} />
          </g>
        )}
        {ties && (
          <g className={s.tie}>
            <path d={ties} transform="translate(0 5)" className={s.tieLo} />
            <path d={ties} className={s.tieTop} />
          </g>
        )}
      </g>
    );
  });
}
