/** Interface icons, 20x20, 1.6 stroke. Kept local so there is no icon-library look. */
const icons = {
  home: <path d="M3.5 9 10 3.5 16.5 9v7a1 1 0 0 1-1 1h-3v-5h-5v5h-3a1 1 0 0 1-1-1V9Z" />,
  daily: (
    <>
      <rect x="3.5" y="4.5" width="13" height="12" rx="2" />
      <path d="M3.5 8.5h13M7 2.5v3M13 2.5v3" />
      <circle cx="10" cy="12.5" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  explore: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="m12.8 7.2-1.6 4-4 1.6 1.6-4 4-1.6Z" />
    </>
  ),
  ranks: <path d="M4 16.5V11M8 16.5V6M12 16.5V9M16 16.5V3.5" />,
  leagues: <path d="M10 2.8 16 5v5c0 3.6-2.5 6.1-6 7.2C6.5 16.1 4 13.6 4 10V5l6-2.2Z" />,
  profile: (
    <>
      <circle cx="10" cy="7" r="3.2" />
      <path d="M3.8 16.8c1.1-2.9 3.3-4.3 6.2-4.3s5.1 1.4 6.2 4.3" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="9" width="11" height="8" rx="2" />
      <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
    </>
  ),
  check: <path d="m5 10.5 3.2 3L15 6.5" />,
  play: <path d="M7 4.8v10.4L15.5 10 7 4.8Z" fill="currentColor" />,
  close: <path d="m5.5 5.5 9 9M14.5 5.5l-9 9" />,
} as const;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {icons[name]}
    </svg>
  );
}
