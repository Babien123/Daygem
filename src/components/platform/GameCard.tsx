import { InView } from "@/components/console/InView";
import { PlaceBadge } from "@/components/console/PlaceBadge";
import { Poster } from "@/components/console/Poster";
import { PosterLink } from "@/components/console/PosterLink";
import { StarPill } from "@/components/rating/StarPill";
import { categoryById } from "@/platform/categories";
import type { CatalogGame } from "@/platform/types";
import { BestScore } from "./BestScore";
import { FavoriteButton } from "./FavoriteButton";
import { NewBadge } from "./NewBadge";
import s from "./GameCard.module.css";

/**
 * A game as a tall poster with its name on it. A live game has a heart (Favorites) in the top-right
 * corner. `showBest` adds the player's best score (from this device) under the category.
 */
export function GameCard({ game, showBest = false, eager = false, bare = false }: { game: CatalogGame; showBest?: boolean; eager?: boolean; /** Just the cover: whoever shows it writes the name beside it. */ bare?: boolean }) {
  const live = game.status === "live";
  const body = (
    <>
      <Poster id={game.id} fill eager={eager} />
      <span className={s.sheen} aria-hidden />
      {live && <NewBadge gameId={game.id} />}
      {live && <PlaceBadge gameId={game.id} />}
      {!bare && (
      <span className={s.label}>
        <b className={s.title}>
          <span>{game.title}</span>
          {live && <StarPill gameId={game.id} className={s.stars} />}
        </b>
        <span className={s.foot}>
          <span>{live ? categoryById(game.category).label : "In development"}</span>
          {showBest && live && <BestScore gameId={game.id} />}
        </span>
      </span>
      )}
    </>
  );
  // The heart is a sibling of the link: a button can't sit inside one.
  return live ? (
    <InView className={s.wrap}>
      <PosterLink gameId={game.id} href={`/play/${game.id}?mode=practice`} className={s.card} data-live title={game.tagline} aria-label={bare ? game.title : undefined}>
        {body}
      </PosterLink>
      <FavoriteButton gameId={game.id} title={game.title} />
    </InView>
  ) : (
    <div className={s.wrap}>
      <div className={s.card} aria-disabled>
        {body}
      </div>
    </div>
  );
}
