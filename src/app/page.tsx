import Link from "next/link";
import { CategoryGlyph } from "@/components/ui/CategoryGlyph";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CategoryChips } from "@/components/platform/CategoryChips";
import { GameCard } from "@/components/platform/GameCard";
import { TodayPanel } from "@/components/platform/TodayPanel";
import { YourWeek } from "@/components/platform/YourWeek";
import { CATALOG, HOME_PICKS, LIVE_GAMES } from "@/games/registry";
import { CATEGORIES, categoryHref } from "@/platform/categories";
import s from "./home.module.css";

export default function HomePage() {
  const counts = new Map<string, number>();
  LIVE_GAMES.forEach((g) => counts.set(g.category, (counts.get(g.category) ?? 0) + 1));
  const picks = HOME_PICKS.map((id) => CATALOG.find((g) => g.id === id)).filter((g) => g !== undefined);

  return (
    <div className="page">
      <TodayPanel hero />

      <section className={s.section}>
        <SectionHeader eyebrow={`Library · ${LIVE_GAMES.length} games`} title="Play anything, any time" link={{ href: "/explore", label: "All games" }} />
        <div className={s.chips}>
          <CategoryChips showAll={false} limit={6} linkTo="page" />
        </div>
        <div className={s.games}>
          {picks.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
        <Link href="/explore" className={s.more}>
          See all {LIVE_GAMES.length} games <span aria-hidden>→</span>
        </Link>
      </section>

      <div className={s.split}>
        <section>
          <SectionHeader eyebrow="Browse" title="Categories" />
          <div className={s.cats}>
            {CATEGORIES.filter((c) => counts.has(c.id)).map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={s.cat} title={c.description}>
                <CategoryGlyph category={c.id} />
                <span className={s.catText}>
                  <span className={s.catLabel}>{c.label}</span>
                  <span className={s.catBlurb}>{c.blurb}</span>
                </span>
                <span className={`${s.catCount} num`}>{counts.get(c.id) ?? 0}</span>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <SectionHeader eyebrow="Competition" title="Your week" link={{ href: "/leaderboards", label: "Leaderboards" }} />
          <YourWeek />
        </section>
      </div>
    </div>
  );
}
