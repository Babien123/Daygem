import type { CSSProperties, ReactNode } from "react";
import type { Who } from "@/games/kit/DuelPieces";
import s from "./Twist.module.css";

/**
 * One corner of the board: a thick plate with nine holes that lifts, turns a quarter and drops back.
 * Its side is drawn in layers that turn on their own, so it stays below the plate at any angle.
 * `lean` tips it a little the way it would turn; `over` lies on top and stays put.
 */
export function Corner({ spin, lean, over, children, ...rest }: { spin?: 1 | -1; lean?: 1 | -1; over?: ReactNode; children: ReactNode } & Record<`data-${string}`, unknown>) {
  const way = (dir?: 1 | -1) => (dir === 1 ? "cw" : dir === -1 ? "ccw" : undefined);
  return (
    <div className={s.quad} data-spin={way(spin)} data-lean={way(lean)} {...rest}>
      <div className={s.lift}>
        {[4, 3, 2, 1].map((k) => (
          <i key={k} className={s.layer} style={{ "--k": k } as CSSProperties} />
        ))}
        <div className={s.plate}>{children}</div>
      </div>
      {over}
    </div>
  );
}

/** `fresh` was put down last; `held` can still be taken back. */
export function Marble({ side, fresh, held }: { side: Who; fresh?: boolean; held?: boolean }) {
  return <span className={s.marble} data-side={side} data-fresh={fresh || undefined} data-held={held || undefined} />;
}

/** It fills a hole for good and breaks every line. */
export function Stone() {
  return (
    <svg viewBox="0 0 40 40" className={s.stone} aria-hidden>
      <circle cx="20" cy="20" r="18" className={s.stoneLo} />
      <path d="M8 21 14 9l12-3 9 9-1 12-9 7-11-2z" className={s.stoneMid} />
      <path d="M14 9l12-3-4 12-8 3z" className={s.stoneHi} />
      <path d="M14 9v12l-6 0z" className={s.stoneTint} />
      <path d="M22 18 35 15l-1 12-9 7z" className={s.stoneDeep} />
    </svg>
  );
}

/** A bent arrow round the outside of corner `q`, the way it will turn. */
export function TurnArrow({ q, dir }: { q: number; dir: 1 | -1 }) {
  // Drawn for the top left corner, turning clockwise: up the left side and over the top. The others are turned or mirrored.
  const turn = [0, 90, 270, 180][q]!;
  return (
    <svg viewBox="0 0 48 48" aria-hidden style={{ transform: `rotate(${turn}deg) ${dir === 1 ? "" : "rotate(90deg) scaleX(-1)"}` }}>
      <path d="M10 37C10 22 18 14 29 14" className={s.arrowLine} />
      <path d="M27 5 41 14 27 23Z" className={s.arrowHead} />
    </svg>
  );
}
