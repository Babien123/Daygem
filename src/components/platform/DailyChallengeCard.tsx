import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { categoryById } from "@/platform/categories";
import type { DailySlotView } from "@/platform/useDaily";
import { GameArt } from "./GameArt";
import s from "./DailyChallengeCard.module.css";

export function DailyChallengeCard({ slot, compact = false, flag }: { slot: DailySlotView; compact?: boolean; flag?: string }) {
  const n = String(slot.index + 1).padStart(2, "0");
  if (compact && slot.game && slot.state !== "locked") return <CompactCard slot={slot} n={n} flag={flag} />;

  if (slot.state === "locked" || !slot.game) {
    return (
      <div className={s.card} data-state="locked">
        <div className={s.head}>
          <span className={`${s.index} num`}>{n}</span>
          <Badge tone="muted">Coming soon</Badge>
        </div>
        <div className={s.lockedArt}>
          <Icon name="lock" size={22} />
        </div>
        <div className={s.body}>
          <h3 className={s.title}>Rotating challenge</h3>
          <p className={s.tagline}>This slot rotates through new games as they launch. A different category every day.</p>
        </div>
      </div>
    );
  }

  const g = slot.game;
  const done = slot.state === "done";

  const top = (
    <>
      <div className={s.head}>
        <span className={`${s.index} num`}>{n}</span>
        {done ? (
          <Badge tone="success">
            <Icon name="check" size={12} /> Done
          </Badge>
        ) : (
          <Badge tone="accent" dot>
            Today
          </Badge>
        )}
      </div>
      <GameArt id={g.id} category={g.category} Cover={g.status === "live" ? g.Cover : undefined} />
      <div className={s.body}>
        <div className="eyebrow">
          {categoryById(g.category).label} · ~{Math.max(1, Math.round(g.durationSec / 60))} min
        </div>
        <h3 className={s.title}>{g.title}</h3>
        {flag && (
          <span className={s.flag} data-testid="toughest">
            {flag}
          </span>
        )}
        <p className={s.tagline}>{g.tagline}</p>
      </div>
    </>
  );

  if (!done) {
    return (
      <Link href={`/play/${g.id}?mode=daily`} className={s.card} data-state="open">
        {top}
        <div className={s.foot}>
          <span className={s.cta}>
            <Icon name="play" size={14} /> Play
          </span>
        </div>
      </Link>
    );
  }

  // Done: today's counted score, plus an obvious way to keep playing.
  return (
    <div className={s.card} data-state="done">
      {top}
      <div className={s.foot}>
        <div className={s.score}>
          <span className="num">{slot.result?.score.toLocaleString("en-US")}</span>
          <span className={s.of}>pts</span>
        </div>
        <Link href={`/play/${g.id}?mode=practice`} className={s.again}>
          <Icon name="play" size={12} /> Play again
        </Link>
      </div>
      <p className={s.againNote}>Today&apos;s score is locked in. Replays are practice and don&apos;t change it.</p>
    </div>
  );
}

/** A slim horizontal card for the home page band. */
function CompactCard({ slot, n, flag }: { slot: DailySlotView; n: string; flag?: string }) {
  const g = slot.game!;
  const done = slot.state === "done";
  const inner = (
    <>
      <div className={s.thumb}>
        <GameArt id={g.id} category={g.category} Cover={g.status === "live" ? g.Cover : undefined} bare />
      </div>
      <div className={s.cBody}>
        <div className={`eyebrow ${s.cEyebrow}`}>
          <span className="num">{n}</span> · {categoryById(g.category).label}
        </div>
        <h3 className={s.cTitle}>
          {g.title}
          {flag && (
            <span className={s.flag} data-testid="toughest">
              {flag}
            </span>
          )}
        </h3>
        <p className={s.cTagline}>{g.tagline}</p>
      </div>
      <div className={s.cSide}>
        {done ? (
          <>
            <span className={`${s.cScore} num`}>{slot.result?.score.toLocaleString("en-US")}</span>
            <Badge tone="success">
              <Icon name="check" size={12} /> Done
            </Badge>
          </>
        ) : (
          <span className={s.cPlay} aria-hidden>
            <Icon name="play" size={14} />
          </span>
        )}
      </div>
    </>
  );
  return done ? (
    <Link href={`/play/${g.id}?mode=practice`} className={s.compact} data-state="done" aria-label={`${g.title}: done, ${slot.result?.score} points. Play again as practice`}>
      {inner}
    </Link>
  ) : (
    <Link href={`/play/${g.id}?mode=daily`} className={s.compact} data-state="open" aria-label={`${g.title}: Play today's challenge`}>
      {inner}
    </Link>
  );
}
