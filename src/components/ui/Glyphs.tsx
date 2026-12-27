import { type ReactNode, useId } from "react";
import type { Glyph } from "@/platform/achievements";

/** Small filled icons used for streaks, freezes, ghosts and achievement badges. */
export function Flame({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12.6 2.2c.4 3-1.4 4.6-2.9 6.2C8.2 10 7 11.6 7 14.2a5 5 0 0 0 10 0c0-2-.8-3.4-1.6-4.4-.2 1.4-.9 2.4-2 2.8.6-3.3-.2-7.4-.8-10.4Z" fill="currentColor" />
      <path d="M12 21.5a3.2 3.2 0 0 1-3.2-3.2c0-1.6 1-2.6 2-3.6.3 1.2 1 1.8 1.8 2 .2-.9.1-1.9-.2-2.7 1.7 1 2.8 2.4 2.8 4.3a3.2 3.2 0 0 1-3.2 3.2Z" fill="rgba(255,255,255,0.55)" />
    </svg>
  );
}

export function Snowflake({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6" />
      <path d="M9.6 4.2 12 6.4l2.4-2.2M9.6 19.8 12 17.6l2.4 2.2M4.4 10.2l3.1-.9-.8-3.1M19.6 13.8l-3.1.9.8 3.1M4.4 13.8l3.1.9-.8 3.1M19.6 10.2l-3.1-.9.8-3.1" />
    </svg>
  );
}

export function GhostIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 2.8a7.2 7.2 0 0 0-7.2 7.2v10.6l2.4-1.8 2.4 1.8 2.4-1.8 2.4 1.8 2.4-1.8 2.4 1.8V10A7.2 7.2 0 0 0 12 2.8Z" fill="currentColor" />
      <circle cx="9.3" cy="10.4" r="1.4" fill="#0d0d10" />
      <circle cx="14.7" cy="10.4" r="1.4" fill="#0d0d10" />
    </svg>
  );
}

const PATHS: Record<Glyph, ReactNode> = {
  flame: <path d="M12.6 3.2c.4 3-1.4 4.6-2.9 6.2C8.2 11 7 12.6 7 15.2a5 5 0 0 0 10 0c0-2-.8-3.4-1.6-4.4-.2 1.4-.9 2.4-2 2.8.6-3.3-.2-7.4-.8-10.4Z" />,
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.8l-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8Z" />,
  grid: <path d="M5 5h5.5v5.5H5zM13.5 5H19v5.5h-5.5zM5 13.5h5.5V19H5zM13.5 13.5H19V19h-5.5z" />,
  ghost: <path d="M12 3.8A6.2 6.2 0 0 0 5.8 10v9.2l2-1.5 2.1 1.5 2.1-1.5 2.1 1.5 2.1-1.5 2 1.5V10A6.2 6.2 0 0 0 12 3.8Z" />,
  crown: <path d="M4 8l4 3.5L12 5l4 6.5L20 8l-1.6 10H5.6Z" />,
  compass: <path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm3.6 4.9-2.2 5-5 2.2 2.2-5Z" fillRule="evenodd" />,
  bolt: <path d="M13.5 2.8 5.8 13.2h5.4l-1 8 7.9-10.6h-5.5Z" />,
  shield: <path d="M12 3.2 19 5.8v5.6c0 4.2-2.9 7.2-7 8.4-4.1-1.2-7-4.2-7-8.4V5.8Z" />,
  people: <path d="M9 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm7 .4a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2ZM3 19c.6-3.4 2.9-5.6 6-5.6s5.4 2.2 6 5.6Zm13.4 0c-.3-1.8-1-3.3-2.1-4.4.6-.3 1.2-.4 1.9-.4 2.5 0 4.2 1.8 4.8 4.8Z" />,
  medal: <path d="M8 2.8h8l-2.2 5.4A6 6 0 1 1 10.2 8.2Zm4 8.2a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z" fillRule="evenodd" />,
  sun: <path d="M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6ZM11 2.5h2v3h-2zm0 16h2v3h-2zM2.5 11h3v2h-3zm16 0h3v2h-3zM5 6.4 6.4 5l2.1 2.1-1.4 1.4zm10.5 10.5 1.4-1.4 2.1 2.1-1.4 1.4zM5 17.6l2.1-2.1 1.4 1.4L6.4 19zM15.5 7.1 17.6 5 19 6.4l-2.1 2.1z" />,
  mountain: <path d="M2.5 19.5 9 8.5l3.2 5.2 2.3-3.4 7 9.2Z" />,
  flag: <path d="M5.5 2.8h1.8v18.4H5.5ZM8.6 4.2c2.2-1.1 4.1-.9 6 .1 1.8.9 3.4 1.1 5.1.3v8.6c-1.7.8-3.3.6-5.1-.3-1.9-1-3.8-1.2-6-.1Z" />,
  sparkle: <path d="M12 2.5c.7 4.6 2.9 6.8 7.5 7.5-4.6.7-6.8 2.9-7.5 7.5-.7-4.6-2.9-6.8-7.5-7.5 4.6-.7 6.8-2.9 7.5-7.5Zm6.2 11.8c.3 1.9 1.2 2.8 3.1 3.1-1.9.3-2.8 1.2-3.1 3.1-.3-1.9-1.2-2.8-3.1-3.1 1.9-.3 2.8-1.2 3.1-3.1Z" />,
};

/** An achievement badge: a hexagon in the season's colour (or neutral when locked) with a glyph. */
export function AchievementBadge({ glyph, color, done, size = 44 }: { glyph: Glyph; color: string; done: boolean; size?: number }) {
  // Unique per badge: the same badge can show in two sections of different colours.
  const id = `g${useId().replace(/:/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden data-done={done || undefined}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={done ? color : "var(--p-hi, #2a2a31)"} stopOpacity={done ? 0.95 : 1} />
          <stop offset="1" stopColor={done ? color : "var(--p-lo, #1a1a1f)"} stopOpacity={done ? 0.55 : 1} />
        </linearGradient>
      </defs>
      <path d="M24 2.5 43 13.2v21.6L24 45.5 5 34.8V13.2Z" fill={`url(#${id})`} stroke={done ? color : "rgba(var(--p-tint, 255, 255, 255), 0.45)"} strokeWidth="1.5" />
      <path d="M24 7 39 15.5v17L24 41 9 32.5v-17Z" fill="none" stroke={done ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.05)"} strokeWidth="1" />
      <g transform="translate(12 12)" fill={done ? "#0d0d10" : "rgba(var(--p-tint, 255, 255, 255), 0.8)"}>{PATHS[glyph]}</g>
    </svg>
  );
}
