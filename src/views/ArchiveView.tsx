"use client";

import Link from "next/link";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { gameById } from "@/games/registry";
import { categoryById } from "@/platform/categories";
import { useResults, useToday } from "@/platform/hooks";
import { archiveDays } from "@/platform/report";
import { dailyResult } from "@/platform/results-store";
import { fmt } from "@/platform/share";
import { dateKeyForPuzzle, themeFor } from "@/platform/theme";
import s from "./ArchiveView.module.css";

/** The days take turns through the colours, so a long list is easy to find your way in. */
const HUES = ["violet", "blue", "teal", "pink"] as const;

/**
 * Every earlier Daily Set. Each puzzle can be replayed as a ghost duel against that day's best
 * run; replays never change the score you got on the day.
 */
export function ArchiveView() {
  const today = useToday();
  const results = useResults();
  if (!today) return <div className={`skeleton ${s.sk}`} />;
  const days = archiveDays(today.puzzle);
  return (
    <div className={s.wrap}>
      <header className={s.head}>
        <div className="eyebrow">Archive</div>
        <h1 className={s.title}>Every Daily Set so far</h1>
        <p className={s.lead}>Missed a day, or want another go? Replay any earlier puzzle against the best run on it. Replays are duels: they never change the score you got on the day.</p>
        <Link href="/report" className={s.reportLink}>
          Your weekly report →
        </Link>
      </header>
      {days.length === 0 ? (
        <EmptyState title="The archive starts tomorrow" body="Today's set is the first one. From tomorrow, every earlier Daily Set shows up here." action={<Button href="/daily">Play today&apos;s set</Button>} />
      ) : (
        <ol className={s.days} data-testid="archive">
          {days.map(({ puzzle, games }, n) => {
            const theme = themeFor(puzzle);
            const mine = games.map((g) => dailyResult(results, puzzle, g));
            const played = mine.filter(Boolean).length;
            return (
              <li key={puzzle} className={s.day} data-hue={HUES[n % HUES.length]} data-testid={`archive-${puzzle}`}>
                <div className={s.dayHead}>
                  <span className={`${s.no} num`}>No. {puzzle}</span>
                  <span className={s.date}>{new Date(`${dateKeyForPuzzle(puzzle)}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}</span>
                  {theme && <span className={s.theme}>{categoryById(theme).label} day</span>}
                  <span className={s.done}>{played ? `${played}/${games.length} played` : "missed"}</span>
                </div>
                <div className={s.games}>
                  {games.map((id, i) => {
                    const g = gameById(id);
                    if (!g) return null;
                    const r = mine[i];
                    return (
                      <Link key={id} href={`/play/${id}?mode=ghost&puzzle=${puzzle}`} className={s.game} style={{ ["--c" as string]: `var(--cat-${g.category})` }}>
                        <CategoryGlyph category={g.category} size={16} />
                        <span className={s.gTitle}>{g.title}</span>
                        <span className={`${s.gScore} num`}>{r ? fmt(r.score) : "–"}</span>
                        <span className={s.play} aria-hidden>
                          Replay
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
