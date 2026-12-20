import Link from "next/link";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CategoryChips } from "@/components/platform/CategoryChips";
import { GameCard } from "@/components/platform/GameCard";
import { HomeBento } from "@/components/home/HomeBento";
import { NewShelf } from "@/components/home/NewShelf";
import { LeagueMoveNotice } from "@/components/platform/LeagueNews";
import { CATALOG, HOME_PICKS, LIVE_GAMES } from "@/games/registry";
import s from "./home.module.css";

export default function HomePage() {
  const picks = HOME_PICKS.map((id) => CATALOG.find((g) => g.id === id)).filter((g) => g !== undefined);

  return (
    <div className={`page ${s.home}`}>
      {/* Without the sidebar (tablet, phone) the categories sit on top as chips. */}
      <div className={s.chips}>
        <CategoryChips showAll={false} limit={6} linkTo="page" />
      </div>

      <LeagueMoveNotice />
      <HomeBento />

      <section className={s.section}>
        <SectionHeader eyebrow={`Library · ${LIVE_GAMES.length} games`} title="Play anything, any time" link={{ href: "/explore", label: "All games" }} />
        <div className={s.games}>
          {picks.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
        <Link href="/explore" className={s.more}>
          See all {LIVE_GAMES.length} games <span aria-hidden>→</span>
        </Link>
      </section>

      {/* Desktop only (phones get the shelf inside Today): a quiet row of the newest games. */}
      <div className={s.section}>
        <NewShelf variant="desk" />
      </div>
    </div>
  );
}
