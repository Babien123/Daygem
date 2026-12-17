import Link from "next/link";
import { GameArt } from "@/components/platform/GameArt";
import { Icon } from "@/components/ui/Icon";
import { categoryById } from "@/platform/categories";
import type { DailySlotView } from "@/platform/useDaily";
import s from "./DailyTile.module.css";

/**
 * One of today's three, as a small collectible card: category-coloured frame, a diamond that lights up
 * when it's done, cover art, and one clear action. `next` marks the card to play next (filled button).
 */
export function DailyTile({ slot, next, flag, Title = "h2" }: { slot: DailySlotView; next: boolean; flag?: string; Title?: "h2" | "h3" }) {
  const g = slot.game;
  if (!g || slot.state === "locked") {
    return (
      <div className={s.card} data-state="locked">
        <div className={s.in}>
          <div className={s.top}>
            <span>Coming soon</span>
          </div>
          <div className={s.art}>
            <Icon name="lock" size={20} />
          </div>
          <Title className={s.title}>Rotating</Title>
        </div>
      </div>
    );
  }
  const done = slot.state === "done";
  const cat = categoryById(g.category);
  const mins = Math.max(1, Math.round(g.durationSec / 60));
  return (
    <Link
      href={`/play/${g.id}?mode=${done ? "practice" : "daily"}`}
      className={s.card}
      data-state={slot.state}
      data-next={next || undefined}
      style={{ ["--c" as string]: `var(--cat-${g.category})` }}
      data-testid={`daily-tile-${g.id}`}
    >
      <span className={s.in}>
        <span className={s.top}>
          <span className={s.cat}>{cat.label}</span>
          <i className={s.mark} aria-hidden />
        </span>
        <span className={s.art}>
          <GameArt id={g.id} category={g.category} Cover={g.status === "live" ? g.Cover : undefined} bare />
        </span>
        <Title className={s.title}>{g.title}</Title>
        <span className={s.meta}>
          ~{mins} min
          {flag && (
            <span className={s.flag} data-testid="toughest">
              {" "}
              · {flag.toLowerCase()}
            </span>
          )}
        </span>
        <span className={s.cta}>
          {done ? (
            <>
              <Icon name="check" size={14} /> <span className="num">{slot.result?.score.toLocaleString("en-US")}</span>
              <span className="sr-only"> points. Play again as practice</span>
            </>
          ) : (
            <>
              <Icon name="play" size={12} /> Play
            </>
          )}
        </span>
      </span>
    </Link>
  );
}
