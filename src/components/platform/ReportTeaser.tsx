"use client";

import Link from "next/link";
import { useToday } from "@/platform/hooks";
import { weekdayOf } from "@/platform/theme";
import s from "./ReportTeaser.module.css";

/** On Sundays (and Mondays, for last week) a nudge to read the weekly report. */
export function ReportTeaser() {
  const today = useToday();
  if (!today) return null;
  const wd = weekdayOf(today.puzzle);
  if (wd !== 0 && wd !== 1) return null;
  if (wd === 1 && today.puzzle < 2) return null;
  return (
    <Link href="/report" className={s.teaser} data-testid="report-teaser">
      <span className={s.icon} aria-hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 19V9m6 10V5m6 14v-7m4 7H3" />
        </svg>
      </span>
      <span className={s.text}>
        <b>{wd === 0 ? "Your week in review is ready" : "Last week's report"}</b>
        <span>Days played, best day, strongest category and your league finish.</span>
      </span>
      <span className={s.arrow} aria-hidden>
        →
      </span>
    </Link>
  );
}
