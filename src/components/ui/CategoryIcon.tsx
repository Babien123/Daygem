import type { CategoryId } from "@/platform/types";

/**
 * The solid two-tone icons on the category tiles (CategoryChips). Each shape is lit (`var(--i1)`) or
 * shaded (`var(--i2)`); the tile sets both, so an icon takes its category's colour and turns white when chosen.
 * CategoryGlyph is the thin line version for running text and small labels.
 */
export type CategoryIconId = CategoryId | "recent" | "trending" | "favorites";

const lit = "var(--i1)";
const shade = "var(--i2)";
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

const art: Record<CategoryIconId, React.ReactNode> = {
  recent: (
    <>
      <circle cx="12" cy="12" r="9.5" fill={shade} />
      <path d="M12 6.6V12l3.8 2.4" stroke={lit} strokeWidth="2.6" {...line} />
    </>
  ),
  trending: (
    <>
      <path d="M12.9 1.6c.5 3.3-1 5.1-2.8 7C8.3 10.5 5 12.3 5 16a7 7 0 0 0 14 0c0-3.2-1.5-5.1-2.7-6.5-.3 1.3-.9 2.1-1.8 2.6.5-4-.1-8-1.6-10.5Z" fill={shade} />
      <path d="M12.2 11.8c.2 1.9-3.5 2.9-3.5 6.1a3.4 3.4 0 0 0 6.8 0c0-2.5-1.7-4.1-3.3-6.1Z" fill={lit} />
    </>
  ),
  favorites: (
    <>
      <path d="M12 21S3.3 15.8 2.2 9.9C1.5 6.3 3.9 3.5 7 3.5c2.1 0 3.9 1.1 5 3 1.1-1.9 2.9-3 5-3 3.1 0 5.5 2.8 4.8 6.4C20.7 15.8 12 21 12 21Z" fill={shade} />
      <path d="M5.6 9.2c0-1.5.9-2.5 2.2-2.6" stroke={lit} strokeWidth="2.4" {...line} />
    </>
  ),
  geography: (
    <>
      <circle cx="12" cy="12" r="9.5" fill={shade} />
      <path d="M4.2 8.2c2-3 4.6-4.5 7.6-4.6 1 1.2.2 2.3-1.2 2.9-1.5.6-.9 1.9-2.2 2.6-1.2.6-1.2 2.2.4 2.5 2 .3 3.1 1.3 2.7 3.1-.3 1.5-1.6 1.8-1.7 3.7-.1 1.2-1.3 1.1-2 .1-.9-1.3-.6-2.8-1.7-4-1-1.1-2.5-1.4-2.9-3 .1-1.2.4-2.3 1-3.3ZM15.2 9.3c1.5-1.3 3.7-1 5.2.2.7 2.4.3 4.7-1 6.7-1.4.9-2.3-.2-2.4-1.7-.1-1.3-1-1.3-1.8-2.2-.8-.9-.9-2.2 0-3Z" fill={lit} />
    </>
  ),
  memory: (
    <>
      <rect x="2.5" y="2.5" width="8.7" height="8.7" rx="2.5" fill={lit} />
      <rect x="12.8" y="2.5" width="8.7" height="8.7" rx="2.5" fill={shade} />
      <rect x="2.5" y="12.8" width="8.7" height="8.7" rx="2.5" fill={shade} />
      <rect x="12.8" y="12.8" width="8.7" height="8.7" rx="2.5" fill={lit} />
    </>
  ),
  reaction: (
    <>
      <path d="M14.3 1.5 4.2 13.6h6.3L12 9l2.3-7.5Z" fill={lit} />
      <path d="M9.7 22.5 19.8 10.2h-6.3l-3 3.4-.8 8.9Z" fill={shade} />
      <path d="M10.5 13.6h1.7l1.3-3.4h-2.7Z" fill={lit} />
    </>
  ),
  logic: (
    <>
      <path d="M6 5.5h4.5L14 12l-3.5 6.5H6M14 12h4" stroke={shade} strokeWidth="2.6" {...line} />
      <circle cx="5" cy="5.5" r="3" fill={lit} />
      <circle cx="5" cy="18.5" r="3" fill={lit} />
      <circle cx="18.7" cy="12" r="3.6" fill={lit} />
    </>
  ),
  spatial: (
    <>
      <path d="M12 2 20.8 7 12 12 3.2 7 12 2Z" fill={lit} />
      <path d="M2.6 8.5 11.2 13.4V22.3L2.6 17.3V8.5Z" fill={shade} />
      <path d="M21.4 8.5 12.8 13.4V22.3L21.4 17.3V8.5Z" fill={shade} opacity="0.65" />
    </>
  ),
  observation: (
    <>
      <path d="M1.5 12C4.2 7.2 7.7 4.8 12 4.8S19.8 7.2 22.5 12c-2.7 4.8-6.2 7.2-10.5 7.2S4.2 16.8 1.5 12Z" fill={shade} />
      <circle cx="12" cy="12" r="4.7" fill={lit} />
      <circle cx="12" cy="12" r="2" fill={shade} />
    </>
  ),
  estimation: (
    <>
      <rect x="2.5" y="13" width="5.2" height="8.5" rx="1.7" fill={shade} />
      <rect x="9.4" y="8" width="5.2" height="13.5" rx="1.7" fill={shade} />
      <rect x="16.3" y="2.5" width="5.2" height="19" rx="1.7" fill={lit} />
    </>
  ),
  knowledge: (
    <>
      <path d="M11.2 6.2C9 4.6 6 4.2 2 4.4v14.2c4-.2 7 .3 9.2 1.9V6.2Z" fill={lit} />
      <path d="M12.8 6.2C15 4.6 18 4.2 22 4.4v14.2c-4-.2-7 .3-9.2 1.9V6.2Z" fill={shade} />
    </>
  ),
  words: (
    <>
      <rect x="1.8" y="5" width="11.5" height="14" rx="3" fill={lit} />
      <path d="M5 15.3 7.55 8.7l2.55 6.6M5.9 13.2h3.3" stroke="var(--i3)" strokeWidth="1.7" {...line} />
      <path d="M15 5h4.2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H15Z" fill={shade} />
    </>
  ),
  numbers: (
    <>
      <path d="M6.8 3v7.6M3 6.8h7.6M14 6.8h7" stroke={lit} strokeWidth="2.8" {...line} />
      <path d="M4.1 14.7l5.4 5.4M9.5 14.7l-5.4 5.4M14 15.5h7M14 19.5h7" stroke={shade} strokeWidth="2.8" {...line} />
    </>
  ),
  sound: (
    <>
      <path d="M8.5 17.5V5.2l12-2.7v12.8" stroke={shade} strokeWidth="2.7" {...line} />
      <circle cx="6" cy="18" r="3.8" fill={lit} />
      <circle cx="18" cy="15.7" r="3.8" fill={lit} />
    </>
  ),
  arcade: (
    <>
      <path d="M7.2 5.5h9.6c3 0 4.5 2 5 5l.9 5.4c.4 2.7-2.7 4-4.3 2l-1.9-2.4h-9l-1.9 2.4c-1.6 2-4.7.7-4.3-2l.9-5.4c.5-3 2-5 5-5Z" fill={shade} />
      <path d="M8 8.3v4.4M5.8 10.5h4.4" stroke={lit} strokeWidth="2" {...line} />
      <circle cx="15" cy="12" r="1.35" fill={lit} />
      <circle cx="17.7" cy="9.3" r="1.35" fill={lit} />
    </>
  ),
  strategy: (
    <>
      <path d="M5 2.5h3.3V5h2V2.5h3.4V5h2V2.5H19V8.6l-2.3 1.9.9 6.3H6.4l.9-6.3L5 8.6V2.5Z" fill={shade} />
      <rect x="3.8" y="17" width="16.4" height="4.8" rx="1.7" fill={lit} />
    </>
  ),
};

export function CategoryIcon({ id, className }: { id: CategoryIconId; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      {art[id]}
    </svg>
  );
}
