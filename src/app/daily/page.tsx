import type { Metadata } from "next";
import { LeagueLight } from "@/components/console/YouTabs";
import { canonical } from "@/platform/seo";
import { DailyBreakdown } from "@/components/platform/DailyBreakdown";
import { GhostDuels } from "@/components/platform/GhostDuels";
import Link from "next/link";
import { NextTheme } from "@/components/platform/NextTheme";
import { ReportTeaser } from "@/components/platform/ReportTeaser";
import { StreakCard } from "@/components/platform/StreakCard";
import { TodayPanel } from "@/components/platform/TodayPanel";
import s from "./daily.module.css";

export const metadata: Metadata = {
  title: "Daily Challenges: Three New Games Every Day",
  description: "Three quick games, new every day and the same for everyone. Play today's set, keep your streak and see how your score compares.",
  ...canonical("/daily"),
};

export default function DailyPage() {
  return (
    <div className="page you">
      <LeagueLight />
      <TodayPanel />
      <div className={s.lower}>
        <section>
          <h2 className={s.h2}>Your results</h2>
          <DailyBreakdown />
          <div className={s.rules}>
            <h2 className={s.h2}>How the Daily Set works</h2>
            <ul>
              <li>Everyone gets the same games on the same day, and the same puzzle on their first go.</li>
              <li>Scores have no ceiling: accuracy earns points, speed earns much more.</li>
              <li>Play as often as you like. Replays bring new puzzles, and your best score is the one on the leaderboard.</li>
              <li>Every Sunday is a theme day: all three challenges from one category.</li>
              <li>A new set arrives at midnight, your local time.</li>
            </ul>
          </div>
        </section>
        <aside className={s.side}>
          <h2 className={s.h2}>Your streak</h2>
          <StreakCard />
          <ReportTeaser />
          <NextTheme />
        </aside>
      </div>
      <section className={s.ghosts} id="ghosts" aria-labelledby="ghosts-title">
        <div className={s.ghostHead}>
          <h2 id="ghosts-title" className={s.h2}>
            Ghost duels
          </h2>
          <p className={s.ghostLead}>
            Replay yesterday&apos;s puzzles against the best run on each. Duels never change your daily score.{" "}
            <Link href="/archive" className={s.archiveLink}>
              All earlier sets in the archive →
            </Link>
          </p>
        </div>
        <GhostDuels />
      </section>
    </div>
  );
}
