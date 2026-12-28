"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { usePane, useShownPath } from "@/components/swipe/pager-store";
import { LeagueRise } from "./LeagueRise";
import { Avatar } from "@/components/ui/Avatar";
import { GemIcon } from "@/components/ui/GemIcon";
import { GEMS } from "@/platform/gem-list";
import { moveNews, rivalOfWeek } from "@/platform/league-news";
import { createLocalStore } from "@/platform/local-store";
import { useLeague } from "@/platform/useSocial";
import s from "./LeagueNews.module.css";

/** Notices you've closed, newest last (only the last few are kept). */
const seen = createLocalStore<string[]>("daygem:league-news", () => []);

type League = NonNullable<ReturnType<typeof useLeague>>;
/** One key per week (or month), so the notice comes back the next time you move. */
const periodKey = (l: League) => (l as { period?: { id: string } }).period?.id ?? `w${l.week}`;

/**
 * Shown once at the start of a week after you changed league, on the home page or the Leagues page, until you
 * close it. Moving up gets the whole screen (LeagueRise); moving down is a quiet card.
 */
export function LeagueMoveNotice() {
  const league = useLeague();
  const onLeagues = useShownPath() === "/leagues";
  const closed = useSyncExternalStore(seen.subscribe, seen.get, seen.getServerSnapshot);
  const inPane = usePane() !== null;
  const news = useMemo(() => (league ? moveNews(league, periodKey(league)) : null), [league]);
  // Noted as seen the moment it is closed, though it takes a moment to fade: it must never come twice.
  const [fading, setFading] = useState(false);
  if (!news || (closed.includes(news.key) && !fading)) return null;
  const close = () => seen.update((k) => [...k.filter((x) => x !== news.key), news.key].slice(-12));
  const month = periodKey(league!).startsWith("m");
  // The pages lying ready beside the real one keep quiet: it is one moment, on the page you are on.
  if (news.moved === "up") {
    if (inPane) return null;
    const closeRise = () => {
      setFading(true);
      close();
    };
    return <LeagueRise news={news} period={month ? "month" : "week"} onLeagues={onLeagues} onClose={closeRise} onGone={() => setFading(false)} />;
  }
  return (
    <section className={s.notice} data-hue="ruby" data-moved={news.moved} role="status" data-testid="league-move-notice">
      <span className={s.gem}>
        <GemIcon gem={GEMS[news.toTier]!} size={44} />
      </span>
      <div className={s.text}>
        <b>You dropped to {news.to}.</b>
        <span>
          {news.rank ? `You finished #${news.rank} in ${news.from} last ${month ? "month" : "week"}. ` : ""}
          Finish top five this {month ? "month" : "week"} to win {news.from} back.
        </span>
      </div>
      <div className={s.actions}>
        {!onLeagues && (
          <Link href="/leagues" className={s.link} onClick={close}>
            See your group
          </Link>
        )}
        <button type="button" className={s.close} onClick={close} aria-label="Close" data-testid="league-move-close">
          ×
        </button>
      </div>
    </section>
  );
}

/** The one name to chase this week, with how far apart you are. */
export function RivalOfWeek({ compact = false }: { compact?: boolean }) {
  const league = useLeague();
  const rival = useMemo(() => (league ? rivalOfWeek(league) : null), [league]);
  if (!rival) return null;
  const m = rival.row.member;
  const real = m.kind === "player" || m.kind === "friend";
  const gap = rival.gap === 0 ? "level on points" : `${rival.gap} ${rival.gap === 1 ? "point" : "points"} ${rival.ahead ? "ahead of you" : "behind you"}`;
  return (
    <section className={s.rival} data-hue="blue" data-compact={compact || undefined} data-testid="rival-of-week">
      <Avatar name={m.name} persona={m.persona} kind={m.kind} size={compact ? 32 : 40} />
      <div className={s.text}>
        <span className="eyebrow">Rival of the week</span>
        <b>
          {m.name} <span className={`${s.rank} num`}>#{rival.row.rank}</span>
        </b>
        <span>
          {gap}. {rival.ahead ? "Beat them in today's set to close the gap." : "Keep playing to stay in front."}
          {!real && m.persona ? ` ${m.persona.label} practice rival.` : ""}
        </span>
      </div>
    </section>
  );
}
