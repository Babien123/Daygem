import s from "./Poster.module.css";

/** Changes with every deployment, so posters can be cached for good. */
const VERSION = process.env.NEXT_PUBLIC_COVER_VERSION ?? "";

/** A game's tall poster, pre-rendered by scripts/build-covers.mjs to public/posters. */
export const posterSrc = (gameId: string) => `/posters/${gameId}.svg${VERSION ? `?v=${VERSION}` : ""}`;

/** The same poster as a tiny picture, for the blurred light behind the pages. */
export const glowSrc = (gameId: string) => `/posters/${gameId}.glow.webp${VERSION ? `?v=${VERSION}` : ""}`;

/**
 * The tall art tile of a game: the poster with a glass edge. Fills its parent's width at 3:4 unless
 * `fill` is set, in which case it takes the parent's box. Decorative: the name sits beside or on it.
 */
export function Poster({ id, eager, fill, className, priority }: { id: string; eager?: boolean; fill?: boolean; className?: string; /** The page's main picture: fetched before the others. */ priority?: boolean }) {
  return (
    <span className={`${s.poster}${className ? ` ${className}` : ""}`} data-fill={fill || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise */}
      <img src={posterSrc(id)} alt="" loading={eager || priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" draggable={false} />
    </span>
  );
}
