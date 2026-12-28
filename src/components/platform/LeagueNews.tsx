"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { useShownPath } from "@/components/swipe/pager-store";
import { Avatar } from "@/components/ui/Avatar";
import { GemIcon } from "@/components/ui/GemIcon";
import { GEMS } from "@/platform/gem-list";
import { TIERS } from "@/platform/league";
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
 * "You moved up to Topaz!": shown once at the start of a week after you were promoted or relegated,
 * on the home page and the Leagues page until you close it.
 */
export function LeagueMoveNotice() {
  const league = useLeague();
  const onLeagues = useShownPath() === "/leagues";
  const closed = useSyncExternalStore(seen.subscribe, seen.get, seen.getServerSnapshot);
  const news = useMemo(() => (league ? moveNews(league, periodKey(league)) : null), [league]);
  if (!news || closed.includes(news.key)) return null;
  const up = news.moved === "up";
  const close = () => seen.update((k) => [...k.filter((x) => x !== news.key), news.key].slice(-12));
  return (
    <section className={s.notice} data-hue={up ? "green" : "ruby"} data-moved={news.moved} role="status" data-testid="league-move-notice">
      <span className={s.gem}>
        <GemIcon gem={GEMS[news.toTier]!} size={44} />
      </span>
      <div className={s.text}>
        <b>{up ? `You moved up to ${news.to}!` : `You dropped to ${news.to}.`}</b>
        <span>
          {news.rank ? `You finished #${news.rank} in ${news.from} last ${periodKey(league!).startsWith("m") ? "month" : "week"}. ` : ""}
          {up
            ? news.toTier === TIERS.length - 1
              ? "Welcome to the top tier."
              : `Finish top five again to reach ${TIERS[news.toTier + 1]}.`
            : `Finish top five this ${periodKey(league!).startsWith("m") ? "month" : "week"} to win ${news.from} back.`}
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
