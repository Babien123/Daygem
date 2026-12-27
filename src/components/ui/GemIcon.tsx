import { useId } from "react";
import type { Gem } from "@/platform/gem-list";

/**
 * A faceted gem, drawn per gem colour. `dim` draws an uncollected silhouette, `flawless` adds a sparkle.
 * Pure SVG with plain hex fills (no color-mix, which flickers in animated SVG in Chrome).
 */
export function GemIcon({ gem, size = 40, dim = false, flawless = false, title }: { gem: Gem; size?: number; dim?: boolean; flawless?: boolean; title?: string }) {
  const id = useId().replace(/:/g, "");
  const light = dim ? "var(--p-hi, #2a2c31)" : gem.light;
  const dark = dim ? "var(--p-lo, #1b1d21)" : gem.dark;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} data-gem={gem.id} data-dim={dim || undefined}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {!dim && <ellipse cx="24" cy="41" rx="13" ry="2.6" fill={gem.glow} opacity="0.22" />}
      {/* Crown and pavilion */}
      <path d="M14 8 H34 L43 18 L24 42 L5 18 Z" fill={`url(#g${id})`} stroke={dim ? "var(--gem-line, #3a3d44)" : light} strokeOpacity={dim ? 1 : 0.55} strokeWidth="1" strokeLinejoin="round" />
      {/* Table */}
      <path d="M14 8 L19 18 H29 L34 8" fill="none" stroke={dim ? "var(--gem-line, #3a3d44)" : "#ffffff"} strokeOpacity={dim ? 0.8 : 0.45} strokeWidth="1" strokeLinejoin="round" />
      <path d="M5 18 H43" stroke={dim ? "var(--gem-line, #3a3d44)" : "#ffffff"} strokeOpacity={dim ? 0.8 : 0.4} strokeWidth="1" />
      {/* Pavilion facets */}
      <path d="M19 18 L24 42 L29 18" fill="none" stroke={dim ? "var(--gem-line, #3a3d44)" : dark} strokeOpacity={dim ? 0.8 : 0.5} strokeWidth="1" />
      {!dim && <path d="M14 8 L19 18 L5 18 Z" fill="#ffffff" opacity="0.28" />}
      {!dim && <path d="M19 18 H29 L24 42 Z" fill="#ffffff" opacity="0.1" />}
      {flawless && !dim && (
        <path d="M38 3 L39.4 6.6 L43 8 L39.4 9.4 L38 13 L36.6 9.4 L33 8 L36.6 6.6 Z" fill="#ffffff">
          <animate attributeName="opacity" values="1;0.35;1" dur="2.4s" repeatCount="indefinite" />
        </path>
      )}
    </svg>
  );
}
