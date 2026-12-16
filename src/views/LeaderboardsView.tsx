import Link from "next/link";
import { LeaderboardPreview } from "@/components/platform/LeaderboardPreview";
import s from "@/app/leaderboards/leaderboards.module.css";

const BOARDS = [
  { id: "daily", label: "Daily", blurb: "Daily Set totals for today's puzzle." },
  { id: "games", label: "By game", blurb: "Best scores in each game." },
  { id: "weekly", label: "Weekly", blurb: "Your best five Daily Set totals this week." },
] as const;

export function LeaderboardsView({ board }: { board?: string }) {
  const active = BOARDS.find((b) => b.id === board) ?? BOARDS[0];
  return (
    <div className="page">
      <header className={s.head}>
        <div className="eyebrow">Competition</div>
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
      <LeaderboardPreview board={active.id} />
    </div>
  );
}
