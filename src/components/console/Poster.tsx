import s from "./Poster.module.css";

/** Changes with every deployment, so posters can be cached for good. */
const VERSION = process.env.NEXT_PUBLIC_COVER_VERSION ?? "";

/**
 * A game's tall poster as a picture. scripts/build-covers.mjs draws each one as SVG and renders it to
 * public/posters in two sizes: 720 px wide ("large": the home screen, a game's own page) and 360 px.
 */
export const posterSrc = (gameId: string, large = false) => `/posters/${gameId}${large ? "" : ".s"}.webp${VERSION ? `?v=${VERSION}` : ""}`;

/** The poster as a tiny, already blurred picture: the light behind the pages. */
export const washSrc = (gameId: string) => `/posters/${gameId}.wash.webp${VERSION ? `?v=${VERSION}` : ""}`;

/** The same poster as a tiny sharp picture, for the light of a card being turned. */
export const glowSrc = (gameId: string) => `/posters/${gameId}.glow.webp${VERSION ? `?v=${VERSION}` : ""}`;

/**
 * The tall art tile of a game: the poster with a glass edge. Fills its parent's width at 3:4 unless
 * `fill` is set, in which case it takes the parent's box. Decorative: the name sits beside or on it.
 */
export function Poster({ id, eager, fill, className, priority, large }: { id: string; eager?: boolean; fill?: boolean; className?: string; /** The page's main picture: fetched before the others. */ priority?: boolean; /** Shown big: the 720 px picture. */ large?: boolean }) {
  return (
    <span className={`${s.poster}${className ? ` ${className}` : ""}`} data-fill={fill || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered at build, nothing left to optimise */}
      <img src={posterSrc(id, large)} alt="" width={large ? 720 : 360} height={large ? 960 : 480} loading={eager || priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" draggable={false} />
    </span>
  );
}
