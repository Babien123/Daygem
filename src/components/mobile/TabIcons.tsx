/**
 * The phone tab bar's icons: small filled illustrations with a light top face and a darker lip,
 * so they read like objects rather than outlines. Drawn on a 32x32 grid.
 */
export type TabIconName = "today" | "games" | "leagues" | "ranks" | "you";

const icons: Record<TabIconName, React.ReactNode> = {
  // A cut gem: today's set.
  today: (
    <>
      <path d="M6 12.5 10.6 6h10.8l4.6 6.5L16 27.5Z" fill="#5b45d6" />
      <path d="M6 12.5 10.6 6h10.8l4.6 6.5Z" fill="#b6a8ff" />
      <path d="M10.6 6 13 12.5 16 6l3 6.5L21.4 6" fill="none" stroke="#7d69f0" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M6 12.5h20L16 27.5Z" fill="#8b7cf6" />
      <path d="M13 12.5 16 27.5l3-15Z" fill="#a597ff" />
      <path d="M9 8.6 10.6 6h2.2l-2 3.4Z" fill="#fff" opacity=".7" />
    </>
  ),
  // Four tiles in category colours: the game library.
  games: (
    <>
      <rect x="4.5" y="5.5" width="10.5" height="10.5" rx="3" fill="#b04f7a" />
      <rect x="4.5" y="4.5" width="10.5" height="10.5" rx="3" fill="#e08fb0" />
      <rect x="17" y="5.5" width="10.5" height="10.5" rx="3" fill="#3f78ad" />
      <rect x="17" y="4.5" width="10.5" height="10.5" rx="3" fill="#6fa8dc" />
      <rect x="4.5" y="18" width="10.5" height="10.5" rx="3" fill="#3f8f6c" />
      <rect x="4.5" y="17" width="10.5" height="10.5" rx="3" fill="#7fc4a6" />
      <rect x="17" y="18" width="10.5" height="10.5" rx="3" fill="#b9862c" />
      <rect x="17" y="17" width="10.5" height="10.5" rx="3" fill="#f0c866" />
    </>
  ),
  // A shield with a chevron: the weekly league.
  leagues: (
    <>
      <path d="M16 3.8 26 7.4v8.2c0 6-4.2 10.2-10 12.2-5.8-2-10-6.2-10-12.2V7.4Z" fill="#b9862c" />
      <path d="M16 3.8 26 7.4v7.6c0 5.6-4.2 9.6-10 11.6-5.8-2-10-6-10-11.6V7.4Z" fill="#f0c866" />
      <path d="M16 6.4 23.5 9v6.2c0 4.3-3.1 7.4-7.5 9Z" fill="#ffdf8f" />
      <path d="m11 17.2 5-4.4 5 4.4" fill="none" stroke="#8a5d12" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // A podium: leaderboards.
  ranks: (
    <>
      <rect x="11.2" y="9" width="9.6" height="19" rx="2" fill="#2f8f97" />
      <rect x="11.2" y="8" width="9.6" height="19" rx="2" fill="#6cc2c9" />
      <rect x="3.5" y="15" width="8.4" height="13" rx="2" fill="#3f78ad" />
      <rect x="3.5" y="14" width="8.4" height="13" rx="2" fill="#6fa8dc" />
      <rect x="20.1" y="18" width="8.4" height="10" rx="2" fill="#7a4fb0" />
      <rect x="20.1" y="17" width="8.4" height="10" rx="2" fill="#c98bd9" />
      <path d="m16 2.8 1.3 2.6 2.8.4-2 2 .5 2.8L16 9.3l-2.6 1.3.5-2.8-2-2 2.8-.4Z" fill="#f0c866" />
    </>
  ),
  // A face in a circle: you.
  you: (
    <>
      <circle cx="16" cy="17" r="12" fill="#b04f63" />
      <circle cx="16" cy="16" r="12" fill="#e07a6a" />
      <circle cx="16" cy="13" r="4.6" fill="#ffd9cf" />
      <path d="M7.6 24.6c1.6-3.6 4.6-5.6 8.4-5.6s6.8 2 8.4 5.6A12 12 0 0 1 16 28a12 12 0 0 1-8.4-3.4Z" fill="#ffd9cf" />
    </>
  ),
};

export function TabIcon({ name, size = 30 }: { name: TabIconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      {icons[name]}
    </svg>
  );
}
