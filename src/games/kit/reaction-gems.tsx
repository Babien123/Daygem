/** Shared art for the reaction games: gems to grab and things to avoid. */
export type GemKind = "gem" | "gold" | "bomb" | "rock";

/** The things that pop up: a faceted emerald, a gold gem, or a bomb with a lit fuse. */
export function GemArt({ kind }: { kind: GemKind }) {
  if (kind === "rock") {
    return (
      <svg viewBox="0 0 100 100" aria-hidden>
        <polygon points="18,58 26,30 48,16 72,22 88,44 84,72 62,88 32,84" fill="#56505c" stroke="#ff4b3a" strokeWidth="5" strokeLinejoin="round" />
        <polygon points="26,30 48,16 52,40 30,50" fill="#79727f" />
        <polygon points="52,40 72,22 88,44 64,56" fill="#665f6c" />
        <polygon points="30,50 52,40 64,56 62,88 32,84 18,58" fill="#423d47" />
        <path d="M40 60 L52 52 M60 66 L70 58" stroke="#2a262e" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "bomb") {
    return (
      <svg viewBox="12 2 76 96" aria-hidden>
        <circle cx="50" cy="60" r="34" fill="#ff3b30" opacity="0.22" />
        <circle cx="50" cy="60" r="29" fill="#141418" stroke="#ff4b3a" strokeWidth="4" />
        <ellipse cx="40" cy="49" rx="9" ry="6" fill="#4a4a55" transform="rotate(-30 40 49)" />
        <rect x="45" y="23" width="12" height="10" rx="2" fill="#2c2c33" />
        <path d="M51 23 C 54 14, 62 12, 66 10" stroke="#c9a66b" strokeWidth="3" fill="none" strokeLinecap="round" />
        <g className="whack-spark">
          <circle cx="67" cy="9" r="6" fill="#ffd34d" />
          <circle cx="67" cy="9" r="3" fill="#fff" />
        </g>
        <path d="M40 58 L60 74 M60 58 L40 74" stroke="#ff4b3a" strokeWidth="6" strokeLinecap="round" />
      </svg>
    );
  }
  const c = kind === "gold" ? { main: "#ffcc33", light: "#fff1a6", dark: "#c98a0a", deep: "#9a6400" } : { main: "#2fd998", light: "#a8f8d6", dark: "#0f9d68", deep: "#087049" };
  return (
    <svg viewBox="14 12 72 78" aria-hidden>
      <polygon points="22,40 36,22 64,22 78,40 50,86" fill={c.main} />
      <polygon points="36,22 50,40 64,22" fill={c.light} />
      <polygon points="22,40 36,22 50,40" fill={c.dark} opacity="0.55" />
      <polygon points="64,22 78,40 50,40" fill={c.light} opacity="0.7" />
      <polygon points="22,40 50,40 50,86" fill={c.dark} />
      <polygon points="50,40 78,40 50,86" fill={c.main} />
      <polygon points="36,40 50,40 50,86" fill={c.deep} opacity="0.5" />
      <polygon points="22,40 36,22 64,22 78,40 50,86" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinejoin="round" />
      <path d="M40 30 L44 26" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {kind === "gold" && <path d="M80 14 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff" />}
    </svg>
  );
}
