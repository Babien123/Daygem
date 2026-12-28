import type { CSSProperties, ReactNode } from "react";
import s from "./DuelPieces.module.css";

/**
 * Pieces for the duels: yours are gold, the computer's the colour that stands out most against the room.
 * Everything here is flat fills with darker shading, so the pieces look the same on phones that force dark pages.
 */
export type Who = "you" | "ai";

/** A pawn standing on the board, seen a little from above. The drawing is 48 x 60, its foot at (24, 50). */
export function PawnShape({ side }: { side: Who }) {
  return (
    <g className={s.piece} data-side={side}>
      <ellipse cx="24" cy="54" rx="21" ry="6" className={s.shade} />
      <path d="M5 47v4c0 4 8.5 7 19 7s19-3 19-7v-4z" className={s.lo} />
      <ellipse cx="24" cy="47" rx="19" ry="7" className={s.b} />
      <path d="M18 24c0 8.5-3 13.5-8.5 18.5C10 46 16 48.5 24 48.5S38 46 38.5 42.5C33 37.5 30 32.5 30 24z" className={s.a} />
      <path d="M25 24.5c1 9 3 15 5.5 23.3 4.7-1 7.7-2.9 8-5.3C33 37.5 30 32.5 30 24z" className={s.b} />
      <ellipse cx="24" cy="25.5" rx="11" ry="4" className={s.lo} />
      <ellipse cx="24" cy="23.5" rx="11" ry="4" className={s.a} />
      <circle cx="24" cy="13" r="11.5" className={s.b} />
      <path d="M24 1.5A11.5 11.5 0 0 0 13.8 18.3C19 21.5 30.5 17 33.6 6.7A11.5 11.5 0 0 0 24 1.5z" className={s.a} />
      <ellipse cx="19.5" cy="7.6" rx="4.3" ry="2.7" transform="rotate(-32 19.5 7.6)" className={s.glint} />
      <path d="M20.5 28c-.4 6-2.6 10.5-6.2 14.5" className={s.gleam} />
    </g>
  );
}

export function Pawn({ side, className }: { side: Who; className?: string }) {
  return (
    <svg viewBox="0 0 48 60" className={`${s.pawn} ${className ?? ""}`} aria-hidden>
      <PawnShape side={side} />
    </svg>
  );
}

/** A thick round piece. It fills the box it is given; put a scale or a lift on that box. */
export function Disc({ side, className, style }: { side: Who; className?: string; style?: CSSProperties }) {
  return <span className={`${s.disc} ${className ?? ""}`} data-side={side} style={style} />;
}

/* ---------- small drawings for the first-time tips ---------- */

/** A little board on its own thick plate, `w` x `h` squares of 30. `head` = room above it, for something in the air; `style` can recolour it (--room-b is the squares). */
export function MiniBoard({ w, h = w, head = 0, scale = 1, style, children }: { w: number; h?: number; head?: number; scale?: number; style?: CSSProperties; children: ReactNode }) {
  const [width, height] = [w * 30 + 14, h * 30 + 19 + head];
  return (
    <svg viewBox={`-7 ${-7 - head} ${width} ${height}`} width={width * scale} height={height * scale} className={s.mini} style={style} aria-hidden>
      <rect x="-6" y="-1" width={w * 30 + 12} height={h * 30 + 12} rx="12" className={s.plateLo} />
      <rect x="-6" y="-6" width={w * 30 + 12} height={h * 30 + 12} rx="12" className={s.plate} />
      {children}
    </svg>
  );
}

/** A square of the little board. `tone`: alt = the other colour of a chequered board, on = one you can go to, hole = gone. */
export function MiniTile({ x, y, tone }: { x: number; y: number; tone?: "alt" | "on" | "hole" | "you" | "ai" }) {
  return (
    <g data-tone={tone}>
      <rect x={x * 30 + 1.5} y={y * 30 + 1.5} width="27" height="27" rx="6" className={s.tileLo} />
      {tone !== "hole" && <rect x={x * 30 + 1.5} y={y * 30 + 1.5} width="27" height="24" rx="6" className={s.tile} />}
    </g>
  );
}

export function MiniDisc({ x, y, side }: { x: number; y: number; side: Who }) {
  const [cx, cy] = [x * 30 + 15, y * 30 + 14];
  return (
    <g className={s.piece} data-side={side}>
      <circle cx={cx} cy={cy + 3} r="10.5" className={s.lo} />
      <circle cx={cx} cy={cy} r="10.5" className={s.b} />
      <circle cx={cx - 0.8} cy={cy - 1.2} r="8.5" className={s.a} />
      <ellipse cx={cx - 3.5} cy={cy - 5} rx="3.4" ry="2" transform={`rotate(-28 ${cx - 3.5} ${cy - 5})`} className={s.glint} />
    </g>
  );
}

export function MiniPawn({ x, y, side }: { x: number; y: number; side: Who }) {
  return (
    <g transform={`translate(${x * 30 + 3} ${y * 30 - 5}) scale(0.5)`}>
      <PawnShape side={side} />
    </g>
  );
}

/** Where a piece can go (a dot), or a piece that can be taken (a ring). */
export function MiniMark({ x, y, ring = false }: { x: number; y: number; ring?: boolean }) {
  return <circle cx={x * 30 + 15} cy={y * 30 + 14} r={ring ? 13.5 : 4.5} className={ring ? s.markRing : s.markDot} />;
}
