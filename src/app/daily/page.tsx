import type { Metadata } from "next";
import { DailyBreakdown } from "@/components/platform/DailyBreakdown";
import { GhostDuels } from "@/components/platform/GhostDuels";
import Link from "next/link";
import { NextTheme } from "@/components/platform/NextTheme";
import { ReportTeaser } from "@/components/platform/ReportTeaser";
import { StreakCard } from "@/components/platform/StreakCard";
import { TodayPanel } from "@/components/platform/TodayPanel";
import s from "./daily.module.css";

export const metadata: Metadata = { title: "Daily challenges" };

export default function DailyPage() {
  return (
    <div className="page">
      <TodayPanel />
      <div className={s.lower}>
        <section>
          <h2 className={s.h2}>Your results</h2>
          <DailyBreakdown />
          <div className={s.rules}>
            <h2 className={s.h2}>How the Daily Set works</h2>
            <ul>
              <li>Everyone gets the same challenges on the same day, so scores are directly comparable.</li>
              <li>Scores have no ceiling: accuracy earns points, speed earns much more.</li>
              <li>Your first attempt counts. Practice as much as you like afterwards.</li>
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
