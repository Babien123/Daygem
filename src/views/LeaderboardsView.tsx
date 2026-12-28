import { YouTabs } from "@/components/console/YouTabs";
import Link from "next/link";
import { LeaderboardPreview } from "@/components/platform/LeaderboardPreview";
import s from "@/app/leaderboards/leaderboards.module.css";

const BOARDS = [
  { id: "daily", label: "Daily", blurb: "Everyone who played today's Daily Set, ranked by how many players they beat in each game." },
  { id: "games", label: "By game", blurb: "Every game's best scores today, this week, this month and of all time." },
  { id: "weekly", label: "Weekly", blurb: "The best five Daily Set days from Monday to today." },
] as const;

export function LeaderboardsView({ board, game, variant }: { board?: string; game?: string; variant?: string }) {
  const active = BOARDS.find((b) => b.id === board) ?? BOARDS[0];
  return (
    <div className="page you wide">
      <YouTabs />
      <header className={s.head}>
        <h1 className={s.title}>Leaderboards</h1>
        <p className={s.lead}>{active.blurb}</p>
      </header>
      <div className={s.tabsRow}>
        <nav className={s.tabs} aria-label="Leaderboard type">
          {BOARDS.map((b) => (
            <Link key={b.id} href={`/leaderboards?board=${b.id}`} className={s.tab} aria-current={b.id === active.id ? "page" : undefined}>
              {b.label}
            </Link>
          ))}
        </nav>
        <Link href="/leagues" className={s.leagues}>
          Leagues →
        </Link>
      </div>
      <LeaderboardPreview board={active.id} game={game} variant={variant} />
    </div>
  );
}
