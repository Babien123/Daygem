import type { Tile } from "./logic";

export const PALETTE = ["#a597ff", "#ffd36e", "#5fd4c4", "#f07f9c"] as const;

/** Paths for a tile in a 10 × 10 box, drawn for the top-left corner and turned into place. */
const PATHS: Record<1 | 2 | 3, string> = {
  1: "M0 0 L9.4 0 A9.4 9.4 0 0 1 0 9.4 Z",
  2: "M0 0 L10 0 L0 10 Z",
  3: "M4 0 L8.6 0 A8.6 8.6 0 0 1 0 8.6 L0 4 A4 4 0 0 0 4 0 Z",
};

/** One tile's shape (nothing for an empty tile), as SVG elements in a 10 × 10 box. */
export function TileShape({ tile }: { tile: Tile }) {
  if (tile.shape === 0) return null;
  const fill = PALETTE[tile.color] ?? PALETTE[0];
  if (tile.shape === 4) return <circle cx="5" cy="5" r="2.9" fill={fill} />;
  return <path d={PATHS[tile.shape]} fill={fill} transform={tile.corner ? `rotate(${tile.corner * 90} 5 5)` : undefined} />;
}
