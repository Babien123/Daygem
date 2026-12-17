import type { ReactNode } from "react";
import type { Item, Shape } from "./logic";

/** A guest: a coloured shape with a face. */
export function GuestFigure({ shape, colour, size = 96, mood = "idle" }: { shape: Shape; colour: string; size?: number; mood?: "idle" | "happy" | "sad" }) {
  const body: Record<Shape, ReactNode> = {
    circle: <circle cx="50" cy="52" r="40" />,
    square: <rect x="13" y="15" width="74" height="74" rx="14" />,
    triangle: <path d="M50 8 L92 88 Q93 92 88 92 H12 Q7 92 8 88 Z" />,
    hexagon: <path d="M50 8 L88 30 V74 L50 96 L12 74 V30 Z" />,
    diamond: <path d="M50 4 L94 52 L50 98 L6 52 Z" />,
    star: <path d="M50 6 L62 36 L94 38 L69 59 L78 92 L50 74 L22 92 L31 59 L6 38 L38 36 Z" />,
  };
  const eyeY = shape === "triangle" ? 62 : 50;
  const mouth = mood === "happy" ? `M40 ${eyeY + 13} Q50 ${eyeY + 22} 60 ${eyeY + 13}` : mood === "sad" ? `M41 ${eyeY + 19} Q50 ${eyeY + 12} 59 ${eyeY + 19}` : `M43 ${eyeY + 15} H57`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <g fill={colour} stroke="rgba(0,0,0,0.25)" strokeWidth="2">{body[shape]}</g>
      <circle cx="40" cy={eyeY} r="5" fill="#141317" />
      <circle cx="60" cy={eyeY} r="5" fill="#141317" />
      <circle cx="41.5" cy={eyeY - 1.5} r="1.6" fill="#fff" />
      <circle cx="61.5" cy={eyeY - 1.5} r="1.6" fill="#fff" />
      <path d={mouth} fill="none" stroke="#141317" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Menu item icons, drawn on a 48 x 48 grid. */
export function ItemIcon({ item, size = 40 }: { item: Item; size?: number }) {
  const art: Record<Item, ReactNode> = {
    coffee: (
      <>
        <path d="M17 9q-3 4 0 8M24 7q-3 5 0 10" stroke="#a3a3ad" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M9 20h26v8a11 11 0 0 1-11 11h-4A11 11 0 0 1 9 28z" fill="#f2efe8" />
        <path d="M35 23h3a5 5 0 0 1 0 10h-4" stroke="#f2efe8" strokeWidth="3" fill="none" />
        <ellipse cx="22" cy="21" rx="12" ry="2.6" fill="#6b4226" />
        <ellipse cx="22" cy="42" rx="17" ry="3" fill="#cfcac0" />
      </>
    ),
    tea: (
      <>
        <path d="M9 18h26v10a11 11 0 0 1-11 11h-4A11 11 0 0 1 9 28z" fill="#e9f3e6" />
        <path d="M35 22h3a5 5 0 0 1 0 10h-4" stroke="#e9f3e6" strokeWidth="3" fill="none" />
        <ellipse cx="22" cy="19" rx="12" ry="2.6" fill="#c98a2e" />
        <path d="M26 19 V8" stroke="#a3a3ad" strokeWidth="1.4" />
        <rect x="22" y="4" width="8" height="6" rx="1" fill="#7fc47f" />
        <ellipse cx="22" cy="42" rx="17" ry="3" fill="#cfcac0" />
      </>
    ),
    juice: (
      <>
        <path d="M27 3 L33 2 L30 14" stroke="#ff5a8a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M13 12h22l-3 31H16z" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
        <path d="M14.2 18h19.6l-2.4 23H16.6z" fill="#ff9d2e" />
        <circle cx="35" cy="13" r="5" fill="#ffd04f" stroke="#ff9d2e" strokeWidth="1.5" />
      </>
    ),
    water: (
      <>
        <path d="M13 8h22l-3 35H16z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
        <path d="M14.6 20h18.8l-2 21H16.6z" fill="#5fb2ff" fillOpacity="0.85" />
        <path d="M18 24v12" stroke="#d6ecff" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    cake: (
      <>
        <path d="M6 30 L40 18 V38 H6z" fill="#f7d9a8" />
        <path d="M6 30 L40 18 V23 L6 35z" fill="#ff8fb3" />
        <path d="M6 38h34" stroke="#c9a06a" strokeWidth="2" />
        <circle cx="31" cy="15" r="4.5" fill="#e5374f" />
        <path d="M31 11q2-5 6-6" stroke="#5a8f3a" strokeWidth="1.6" fill="none" />
      </>
    ),
    cookie: (
      <>
        <circle cx="24" cy="25" r="17" fill="#d9a35b" />
        <circle cx="24" cy="25" r="17" fill="none" stroke="#b07c3a" strokeWidth="2" />
        {[
          [17, 18],
          [29, 16],
          [31, 28],
          [19, 31],
          [25, 24],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" fill="#4a2c17" />
        ))}
      </>
    ),
    icecream: (
      <>
        <path d="M14 22 L24 45 L34 22z" fill="#e0a85a" />
        <path d="M17 26l12 8M29 26l-10 11" stroke="#b07c3a" strokeWidth="1.3" />
        <circle cx="24" cy="16" r="11" fill="#ff9ec4" />
        <circle cx="19" cy="12" r="3" fill="#ffd2e4" />
      </>
    ),
    sandwich: (
      <>
        <path d="M5 34 L24 8 L43 34z" fill="#f3d9a4" />
        <path d="M7 34 L24 12 L41 34" fill="none" stroke="#7fc47f" strokeWidth="3" strokeLinejoin="round" />
        <rect x="5" y="34" width="38" height="4" rx="1.5" fill="#e5674f" />
        <rect x="5" y="38" width="38" height="5" rx="2" fill="#e9c37f" />
      </>
    ),
    soup: (
      <>
        <path d="M16 12q-3 3 0 6M24 9q-3 4 0 8M32 12q-3 3 0 6" stroke="#a3a3ad" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M5 23h38a19 17 0 0 1-38 0z" fill="#5fb2ff" />
        <ellipse cx="24" cy="23" rx="19" ry="3.4" fill="#e8913f" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
      {art[item]}
    </svg>
  );
}
