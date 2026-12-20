import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { categoryById } from "@/platform/categories";
import type { CatalogGame } from "@/platform/types";
import { BestScore } from "./BestScore";
import { GameArt } from "./GameArt";
import { NewBadge } from "./NewBadge";
import s from "./GameCard.module.css";

/** `showBest` adds the player's best score (from this device) to the card footer. */
export function GameCard({ game, showBest = false }: { game: CatalogGame; showBest?: boolean }) {
  const live = game.status === "live";
  const body = (
    <>
      <GameArt id={game.id} category={game.category} dim={!live} Cover={game.status === "live" ? game.Cover : undefined} />
      {live && <NewBadge gameId={game.id} />}
      <div className={s.meta}>
        <div className={s.top}>
          <h3 className={s.title}>{game.title}</h3>
          {live ? <Badge tone="success">Play</Badge> : <Badge tone="muted">In development</Badge>}
        </div>
        <p className={s.tagline}>{game.tagline}</p>
        <div className={s.foot}>
          <span>{categoryById(game.category).label}</span>
          <span aria-hidden>·</span>
          <span className="num">~{Math.round(game.durationSec / 60) || 1} min</span>
          {showBest && live && <BestScore gameId={game.id} />}
        </div>
      </div>
    </>
  );
  return live ? (
    <Link href={`/play/${game.id}?mode=practice`} className={s.card} data-live>
      {body}
    </Link>
  ) : (
    <div className={s.card} aria-disabled>
      {body}
    </div>
  );
}
