import type { Kind } from "./logic";

/** Lightest to darkest: table, light facets, body, shade. */
const CUTS = {
  gem: ["#e4fff3", "#8dffd0", "#2fe0a0", "#0b8f5d"],
  gold: ["#fffbe0", "#ffe98a", "#ffc21f", "#c47a08"],
} as const;

/** What falls: the cover's emerald, a gold one, or a glowing rock. Good things are cut and cool, the bad one is hot. */
export function DropArt({ kind }: { kind: Kind }) {
  if (kind === "rock")
    return (
      <svg viewBox="-32 -32 64 64" aria-hidden>
        <path d="M-24,-8 L-9,-28 L17,-24 L29,-2 L21,22 L-4,29 L-26,15Z" fill="#a3263a" stroke="#ffb45a" strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M-24,-8 L-9,-28 L17,-24 L3,-6Z" fill="#ff7f58" />
        <path d="M17,-24 L29,-2 L12,6 L3,-6Z" fill="#e8483f" />
        <path d="M-24,-8 L3,-6 L-4,12 L-26,15Z" fill="#cf3544" />
        <path d="M3,-6 L12,6 L21,22 L-4,29 L-4,12Z" fill="#8c1c3c" />
        <path d="M-15,-2 L-7,3 L-11,10 M8,12 L13,17" fill="none" stroke="#ffc845" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-9,-22 L6,-20" stroke="#ffd9b8" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  const [table, light, body, shade] = CUTS[kind];
  return (
    <svg viewBox="-11 -11.4 22 24.4" aria-hidden>
      <path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill={body} stroke={shade} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-5,-10 L5,-10 L3,-4 L-3,-4Z" fill={table} />
      <path d="M-10,-4 L-5,-10 L-3,-4Z" fill={light} />
      <path d="M-3,-4 L3,-4 L0,12Z" fill={light} />
      <path d="M3,-4 L10,-4 L0,12Z" fill={shade} />
      <path d="M-10,-4 L-5,-10 L5,-10" fill="none" stroke="#fff" strokeWidth="0.7" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M7.4,-10.6 l0.9,2.4 l2.4,0.9 l-2.4,0.9 l-0.9,2.4 l-0.9,-2.4 l-2.4,-0.9 l2.4,-0.9Z" fill="#fff" />
    </svg>
  );
}
