"use client";

import Link from "next/link";
import { LightFace, lightHost, PlayMark } from "@/components/console/LightFace";
import { Button } from "@/components/ui/Button";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { useResults, useToday } from "@/platform/hooks";
import { reportWeekFor, weekReport } from "@/platform/report";
import { fmt } from "@/platform/share";
import { dateKeyForPuzzle } from "@/platform/theme";
import { useLeague } from "@/platform/useSocial";
import s from "./ReportView.module.css";

const day = (p: number, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "short" }) => new Date(`${dateKeyForPuzzle(p)}T12:00:00`).toLocaleDateString("en-US", opts);

/** "Your week": the Sunday report. `week` is any puzzle inside the week to show. */
export function ReportView({ week }: { week?: number }) {
  const today = useToday();
  const results = useResults();
  const league = useLeague();
  if (!today) return <div className={`skeleton ${s.sk}`} />;
  const target = week && week >= 1 && week <= today.puzzle ? week : reportWeekFor(today.puzzle);
  if (target < 1) {
    return (
      <div className={s.wrap}>
        <header className={s.head}>
          <div className="eyebrow">Weekly report</div>
          <h1 className={s.title}>Your first report comes on Sunday</h1>
          <p className={s.lead}>Every Sunday you get a look back at your week: days played, best day, strongest category and where you finished in your league.</p>
        </header>
      </div>
    );
  }
  const r = weekReport(results, target, today.puzzle, league);
  const prev = r.first - 1;
  const next = r.last + 1;
  const maxCat = Math.max(1, ...r.categories.map((c) => c.value));

  return (
    <div className={s.wrap} data-testid="report">
      <header className={s.head}>
        <div className="eyebrow">
          Weekly report · {day(r.first, { day: "numeric", month: "short" })} to {day(r.last, { day: "numeric", month: "short" })}
        </div>
        <h1 className={s.title}>{r.headline}</h1>
        <nav className={s.pager} aria-label="Weeks">
          {prev >= 1 ? (
            <Link href={`/report?week=${prev}`} className={s.pageLink}>
              ← Earlier week
            </Link>
          ) : (
            <span />
          )}
          {next <= today.puzzle && next <= reportWeekFor(today.puzzle) && (
            <Link href={`/report?week=${next}`} className={s.pageLink}>
              Later week →
            </Link>
          )}
        </nav>
      </header>

      <div className={s.tiles}>
        <div className={s.tile} data-hue="violet">
          <span className="eyebrow">Days played</span>
          <b className="num">
            {r.daysPlayed}
            <small>/{r.week.length}</small>
          </b>
          <span className={s.sub}>{r.gamesPlayed} daily games</span>
        </div>
        <div className={s.tile} data-hue="blue">
          <span className="eyebrow">Week total</span>
          <b className="num">{fmt(r.total)}</b>
          <span className={s.sub}>{r.personalBests ? `${r.personalBests} personal ${r.personalBests === 1 ? "best" : "bests"}` : "no new personal bests"}</span>
        </div>
        <div className={s.tile} data-hue="ember">
          <span className="eyebrow">Streak</span>
          <b className="num">
            <StreakFlame streak={r.streak} size={24} /> {r.streak}
          </b>
          <span className={s.sub}>at the end of the week</span>
        </div>
        <Link href="/leagues" className={s.tile} data-hue="pink" data-testid="report-league">
          <span className="eyebrow">League</span>
          <b className="num">{r.league ? `#${r.league.rank}` : "–"}</b>
          <span className={s.sub}>
            {r.league
              ? `${r.league.tier} · ${r.league.outlook === "up" ? (r.league.final ? "moved up" : "on course to move up") : r.league.outlook === "down" ? (r.league.final ? "moved down" : "in the drop zone") : r.league.final ? "stayed" : "safe for now"}`
              : "not ranked this week"}
          </span>
        </Link>
      </div>

      <div className={s.cols}>
        <section className={s.card} data-hue="violet">
          <h2 className={s.h2}>Highlights</h2>
          <ul className={s.list}>
            {r.bestDay ? (
              <li>
                <span>Best day</span>
                <b>
                  {day(r.bestDay.puzzle)} · <span className="num">{fmt(r.bestDay.total)}</span>
                </b>
              </li>
            ) : (
              <li>
                <span>Best day</span>
                <b>No Daily played</b>
              </li>
            )}
            {r.bestRun && (
              <li>
                <span>Best run</span>
                <b>
                  {r.bestRun.title} · <span className="num">{fmt(r.bestRun.score)}</span>
                </b>
              </li>
            )}
            {r.nextTheme && (
              <li>
                <span>Next theme day</span>
                <b>
                  {r.nextTheme.label} · {day(r.nextTheme.puzzle, { weekday: "long", day: "numeric", month: "short" })}
                </b>
              </li>
            )}
          </ul>
        </section>
        <section className={s.card} data-hue="teal">
          <h2 className={s.h2}>Your categories this week</h2>
          {r.categories.length ? (
            <ul className={s.bars}>
              {r.categories.map((c) => (
                <li key={c.id} style={{ ["--c" as string]: `var(--cat-${c.id})` }}>
                  <span className={s.barLabel}>
                    <CategoryGlyph category={c.id} size={14} /> {c.label}
                  </span>
                  <span className={s.barTrack}>
                    <span style={{ width: `${(c.value / maxCat) * 100}%` }} />
                  </span>
                  <span className={`${s.barVal} num`}>{c.value}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.muted}>Nothing played this week.</p>
          )}
          <p className={s.muted}>Average accuracy and speed of every run in the category, 0 to 100.</p>
        </section>
      </div>

      <div className={s.actions}>
        <Button href="/daily" variant="primary" size="lg" className={`${s.play} ${lightHost}`}>
          <LightFace>
            Play today&apos;s set <PlayMark />
          </LightFace>
        </Button>
        <Button href="/archive" variant="ghost" size="lg">
          Archive
        </Button>
      </div>
    </div>
  );
}
