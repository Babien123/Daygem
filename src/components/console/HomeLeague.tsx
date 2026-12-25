"use client";

import Link from "next/link";
import { GemIcon } from "@/components/ui/GemIcon";
import { GEMS } from "@/platform/gems";
import { GROUP_SIZE, TIERS } from "@/platform/league";
import { useLeague } from "@/platform/useSocial";
import s from "./HomeLeague.module.css";

/**
 * Your place in this week's league, as a narrow panel at the far edge of Home. Only very wide screens
 * show it: there the first screen has room to spare, and a big screen should give you more.
 */
export function HomeLeague() {
  const league = useLeague();
  if (!league) return <aside className={s.panel} aria-hidden data-empty />;
  const you = league.you;
  const played = you.daysPlayed > 0;
  // The rows around you: two above, two below, kept to five.
  const at = Math.max(0, Math.min(league.rows.length - 5, you.rank - 3));
  const near = league.rows.slice(at, at + 5);
  return (
    <aside className={s.panel} aria-label="Your league" data-testid="home-league">
      <div className={s.head}>
        <GemIcon gem={GEMS[league.tier]!} size={44} />
        <div>
          <span>This week</span>
          <b>{TIERS[league.tier]} league</b>
        </div>
      </div>
      <p className={s.place}>
        {played ? (
          <>
            <b className="num">{you.rank}</b>
            <span>of {GROUP_SIZE}</span>
          </>
        ) : (
          <span>Play today&apos;s three to get your place.</span>
        )}
      </p>
      <ol className={s.rows}>
        {near.map((r) => (
          <li key={r.member.id} data-you={r.member.kind === "you" || undefined}>
            <span className="num">{r.rank}</span>
            <span>{r.member.kind === "you" ? "You" : r.member.name}</span>
            <b className="num">{r.total.toLocaleString("en-US")}</b>
          </li>
        ))}
      </ol>
      <Link href="/leagues" className={s.more}>
        See your league
      </Link>
    </aside>
  );
}
