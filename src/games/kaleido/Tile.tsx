import { type Tile } from "./logic";

/** Four colours of stained glass: lit from above, deeper below, and the edge the light catches. */
const GLASS = [
  ["#b4f1ff", "#1592e6", "#e3fbff"],
  ["#fff08a", "#ff970f", "#fffbdc"],
  ["#aaffc9", "#0ca563", "#e2ffee"],
  ["#ffd6ec", "#ff4ea6", "#fff0f8"],
] as const;

/** The light falls the same way on every pane, so it says nothing about which one is turned. Drawn once, for all tiles. */
export function GlassDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        {GLASS.map(([, deep], i) => (
          <linearGradient key={i} id={`kaleido-glass-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="10">
            <stop offset="0" stopColor={deep} stopOpacity="0" />
            <stop offset="1" stopColor={deep} />
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}

type Point = readonly [number, number];
/** A point of the top left corner's drawing, turned to one of the other corners. */
const turned = ([x, y]: Point, corner: number): Point => (corner === 0 ? [x, y] : turned([10 - y, x], corner - 1));

/** The outline of a tile's shape in a 10 x 10 box. */
function outline(tile: Tile): string {
  const at = (x: number, y: number) => turned([x, y], tile.corner).join(" ");
  if (tile.shape === 1) return `M${at(0, 0)} L${at(9.4, 0)} A9.4 9.4 0 0 1 ${at(0, 9.4)} Z`;
  if (tile.shape === 2) return `M${at(0, 0)} L${at(10, 0)} L${at(0, 10)} Z`;
  if (tile.shape === 3) return `M${at(4, 0)} L${at(8.6, 0)} A8.6 8.6 0 0 1 ${at(0, 8.6)} L${at(0, 4)} A4 4 0 0 0 ${at(4, 0)} Z`;
  return "M5 1.9 A3.1 3.1 0 1 1 4.99 1.9 Z";
}

/**
 * One tile's shape (nothing for an empty tile), as SVG elements in a 10 x 10 box. Needs GlassDefs on the page.
 * The light colour is a flat fill and only the deep one is a gradient: phones that force dark pages turn light gradients nearly black.
 */
export function TileShape({ tile }: { tile: Tile }) {
  if (tile.shape === 0) return null;
  const d = outline(tile);
  return (
    <>
      <path d={d} fill={GLASS[tile.color]![0]} />
      <path d={d} fill={`url(#kaleido-glass-${tile.color})`} />
      <path d={d} fill="none" stroke={GLASS[tile.color]![2]} strokeWidth="0.42" strokeLinejoin="round" opacity="0.8" />
    </>
  );
}
