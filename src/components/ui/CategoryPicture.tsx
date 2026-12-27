import type { CategoryId } from "@/platform/types";

/** What can be drawn: every category, plus the three lists on Games. */
export type CategoryPictureId = CategoryId | "recent" | "trending" | "favorites";

const VERSION = process.env.NEXT_PUBLIC_COVER_VERSION ?? "";

/**
 * A category's picture in full colour, in the style of the game covers (scripts/build-category-art.mjs).
 * WebP on purpose: browsers that darken pages by themselves repaint SVG (white parts went grey) but leave
 * pictures alone. CategoryGlyph is the thin line version for running text and small labels.
 */
export function CategoryPicture({ id, size = 32, className }: { id: CategoryPictureId; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a tiny static picture
  return <img src={`/category-art/${id}.webp${VERSION ? `?v=${VERSION}` : ""}`} width={size} height={size} alt="" decoding="async" draggable={false} className={className} />;
}

/** The colours of a category's tile, light above and deep below. */
const TILE: Record<CategoryPictureId, readonly [string, string]> = {
  recent: ["#4aa8ff", "#2450d8"],
  trending: ["#ff7a3c", "#d2203c"],
  favorites: ["#c05cff", "#7a1fc8"],
  geography: ["#6a8cff", "#3a35d0"],
  memory: ["#a765ff", "#5a22c9"],
  reaction: ["#ff5a5a", "#b81048"],
  logic: ["#22c98a", "#047a6a"],
  spatial: ["#1fc6d6", "#0a6bb0"],
  observation: ["#8f6bff", "#4d22cf"],
  estimation: ["#ff9a3c", "#d9480f"],
  knowledge: ["#f2b52a", "#b8610a"],
  words: ["#6fcf3a", "#157a45"],
  numbers: ["#ffb52e", "#e2600f"],
  sound: ["#ff5fd0", "#a01fc4"],
  arcade: ["#ff5f98", "#c01a72"],
  strategy: ["#6c86f5", "#3a34b8"],
};

/** Style for anything painted in a category's colours: `--ca` (light) and `--cb` (deep). */
export const categoryPaint = (id: CategoryPictureId) => ({ ["--ca" as string]: TILE[id][0], ["--cb" as string]: TILE[id][1] });
