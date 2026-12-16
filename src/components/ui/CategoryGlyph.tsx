import type { CategoryId } from "@/platform/types";

/**
 * One small geometric mark per category. Drawn on a 24x24 grid with a 1.5 stroke,
 * tinted with the category colour.
 */
const paths: Record<CategoryId, React.ReactNode> = {
  observation: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M2.5 12c2.4-4.2 5.6-6.3 9.5-6.3s7.1 2.1 9.5 6.3c-2.4 4.2-5.6 6.3-9.5 6.3S4.9 16.2 2.5 12Z" />
    </>
  ),
  estimation: (
    <>
      <path d="M4 18h16" />
      <path d="M6 18v-3M10 18v-6M14 18v-4M18 18v-9" />
    </>
  ),
  geography: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.6 3.7 5.4 3.7 8.5s-1.2 5.9-3.7 8.5c-2.5-2.6-3.7-5.4-3.7-8.5S9.5 6.1 12 3.5Z" />
    </>
  ),
  memory: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" stroke="none" opacity="0.5" />
    </>
  ),
  logic: (
    <>
      <path d="M5 6h6l2 6-2 6H5" />
      <path d="M13 12h6" />
      <circle cx="19" cy="12" r="1.2" fill="currentColor" />
    </>
  ),
  spatial: (
    <>
      <path d="M12 3.5 20 8v8l-8 4.5L4 16V8l8-4.5Z" />
      <path d="M4 8l8 4.5L20 8M12 12.5v8" />
    </>
  ),
  knowledge: (
    <>
      <path d="M5 4.5h10.5L19 8v11.5H5V4.5Z" />
      <path d="M8.5 10h7M8.5 13.5h7M8.5 17h4" />
    </>
  ),
  reaction: <path d="M13 3 6 13.5h5L10.5 21 18 10h-5.5L13 3Z" />,
  strategy: (
    <>
      <path d="M4 20h16M7 20v-4h10v4M9 16l-1-6h8l-1 6" />
      <path d="M10 10V7h4v3M12 7V4" />
    </>
  ),
  arcade: (
    <>
      <rect x="3.5" y="7.5" width="17" height="10" rx="3" />
      <path d="M8 10.5v4M6 12.5h4" />
      <circle cx="15.5" cy="11.5" r="0.9" fill="currentColor" />
      <circle cx="17.5" cy="13.5" r="0.9" fill="currentColor" />
    </>
  ),
  words: (
    <>
      <rect x="3.5" y="6" width="7" height="12" rx="1.5" />
      <rect x="13.5" y="6" width="7" height="12" rx="1.5" />
      <path d="M5.5 15l1.5-6 1.5 6M6 13.2h2M15.5 9h2.2a1.5 1.5 0 0 1 0 3h-2.2V9Zm0 3h2.5a1.5 1.5 0 0 1 0 3h-2.5v-3Z" />
    </>
  ),
  sound: (
    <>
      <path d="M9 17.5V6.5l10-2v11" />
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
  numbers: (
    <>
      <path d="M7 4.5v15M4 9h6M14 7l6 6M20 7l-6 6M14 17.5h6" />
    </>
  ),
};

export function CategoryGlyph({ category, size = 20 }: { category: CategoryId; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color: `var(--cat-${category})` }}
      aria-hidden
    >
      {paths[category]}
    </svg>
  );
}
