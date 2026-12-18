import type { Persona } from "@/platform/league";

/**
 * A small generated profile picture: a coloured disc with one of four patterns and the initial.
 * Rivals get theirs from their persona, so the same rival always looks the same.
 */
export function Avatar({ name, persona, kind = "rival", size = 26 }: { name: string; persona?: Persona; kind?: "you" | "friend" | "player" | "rival"; size?: number }) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  const hue = persona?.hue ?? (kind === "you" ? 285 : kind === "friend" ? 150 : kind === "player" ? hueOf(name) : 250);
  const pattern = persona?.pattern ?? (kind === "you" ? -1 : 0);
  const id = `av-${hue}-${pattern}-${size}`;
  const base = `oklch(0.58 0.13 ${hue})`;
  const light = `oklch(0.74 0.12 ${(hue + 40) % 360})`;
  const dark = `oklch(0.4 0.1 ${(hue + 330) % 360})`;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ flex: "none", display: "block" }}>
      <defs>
        <clipPath id={id}>
          <circle cx="16" cy="16" r="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="32" height="32" fill={kind === "you" ? "var(--accent)" : base} />
        {pattern === 0 && <circle cx="26" cy="6" r="12" fill={light} opacity="0.55" />}
        {pattern === 1 && <path d="M0 22 L32 10 V32 H0 Z" fill={dark} opacity="0.6" />}
        {pattern === 2 && (
          <g fill={light} opacity="0.4">
            <circle cx="6" cy="6" r="3" />
            <circle cx="26" cy="26" r="4" />
            <circle cx="27" cy="8" r="2" />
          </g>
        )}
        {pattern === 3 && <path d="M-4 30 Q16 8 36 30 V36 H-4 Z" fill={dark} opacity="0.55" />}
      </g>
      <text x="16" y="21" textAnchor="middle" fontSize="14" fontWeight="700" fill={kind === "you" ? "#0d0d10" : "#fff"} fontFamily="var(--font-display, sans-serif)">
        {initial}
      </text>
    </svg>
  );
}

function hueOf(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}
