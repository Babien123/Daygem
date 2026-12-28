import type { CSSProperties } from "react";
import type { Who } from "@/games/kit/DuelPieces";
import s from "./Turncoat.module.css";

/** How a disc came to lie as it does: just put down, or turned over by a move `from` that way, after `delay` ms. */
export type Move = { kind: "drop" } | { kind: "flip"; from: readonly [number, number]; delay: number };

/**
 * A disc with two sides: yours on one, the computer's on the other. Its belly shows below the top, so you can see
 * what it will turn into. A turned disc leaps up and rolls over, away from the disc that trapped it.
 */
export function Coin({ side, move, className = "" }: { side: Who; move?: Move; className?: string }) {
  const other: Who = side === "you" ? "ai" : "you";
  const flip = move?.kind === "flip" ? move : null;
  const style = flip ? ({ "--rx": -flip.from[1], "--ry": flip.from[0], "--dl": `${flip.delay}ms` } as CSSProperties) : undefined;
  return (
    <span className={`${s.coin} ${className}`} data-side={side} data-move={move?.kind} style={style}>
      <i className={s.belly} />
      <span className={s.body}>
        {flip && [-2, -1, 0, 1, 2].map((z) => <i key={z} className={s.rim} data-side={z < 0 ? other : side} style={{ transform: `translateZ(${z * 1.3}px)` }} />)}
        <i className={s.face} />
        {flip && <i className={`${s.face} ${s.back}`} data-side={other} />}
      </span>
    </span>
  );
}

/** A crystal that stops every line, like the edge of the board. Inside another drawing, give it a place and a size. */
export function Rock(at: { x?: number; y?: number; width?: number; height?: number }) {
  return (
    <svg viewBox="0 0 60 60" {...at} className={s.rock} aria-hidden>
      <path d="M8 41 17 16l18-7 16 14 5 22-13 13-23 1z" className={s.rockShade} />
      <path d="M8 38 17 13l18-7 16 14 4 19-13 13-23 1z" className={s.rockLo} />
      <path d="M8 34 17 10l18-7 16 14 4 19-13 12-23 1z" className={s.rockMid} />
      <path d="M17 10l18-7 2 18-14 9z" className={s.rockHi} />
      <path d="M17 10l6 20-15 4z" className={s.rockTint} />
      <path d="M37 21 51 17l4 19-13 12z" className={s.rockDeep} />
      <path d="M21 11.5 32 7" className={s.rockGlint} />
    </svg>
  );
}
