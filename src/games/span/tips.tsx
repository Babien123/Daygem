import type { CSSProperties } from "react";
import type { Tip } from "@/games/kit/FirstTimeTips";
import { Base, HEX, type Owner, type Rail, TileShape } from "./Hexes";
import s from "./Span.module.css";

type Place = readonly [column: number, row: number];
const COLUMNS = 7;
const ROWS = 3;
/** The odd columns lie half a tile lower. */
const middle = ([c, r]: Place) => [50 + 75 * c, HEX * (r + 0.5 + (c % 2) / 2)] as const;
const PLACES = Array.from({ length: COLUMNS * ROWS }, (_, i) => [i % COLUMNS, Math.floor(i / COLUMNS)] as const).sort((a, b) => middle(a)[1] - middle(b)[1]);

const along = (r: number, dy: number) => Array.from({ length: COLUMNS }, (_, c) => middle([c, r])).flatMap(([x, y]) => [[x - 27, y + dy], [x + 27, y + dy]] as Array<[number, number]>);
const down = (c: number, way: 1 | -1) => Array.from({ length: ROWS }, (_, r) => middle([c, r])).flatMap(([x, y]) => [[x + way * 33, y - HEX / 2 + 5], [x + way * 64, y], [x + way * 33, y + HEX / 2 - 5]] as Array<[number, number]>);
const RAILS: Rail[] = [
  { side: "ai", points: down(0, -1) },
  { side: "ai", points: down(COLUMNS - 1, 1) },
  { side: "you", points: along(0, -HEX / 2 - 15) },
  { side: "you", points: along(ROWS - 1, HEX / 2 + 28) },
];

/** A strip of the board, seven tiles wide and three high. Tiles in `put` are claimed in turn while you watch. */
function Strip({ tiles, put = [], hint }: { tiles: Array<[Owner, Place]>; put?: Array<["you" | "ai", Place]>; hint?: Array<[Place, Place]> }) {
  const at = (p: Place, all: Array<[Owner, Place]>) => all.findIndex(([, q]) => q[0] === p[0] && q[1] === p[1]);
  const lift = (p: Place) => [middle(p)[0], middle(p)[1] - 9] as const;
  return (
    <svg viewBox={`-30 -30 610 ${HEX * 3.5 + 86}`} className={s.tip} aria-hidden>
      <Base spots={PLACES.map(middle)} rails={RAILS} />
      {PLACES.map((p) => {
        const [x, y] = middle(p);
        const fixed = tiles[at(p, tiles)]?.[0];
        const k = at(p, put);
        return (
          <g key={p.join()} transform={`translate(${x - 50} ${y - HEX / 2})`}>
            <g transform={`translate(0 ${fixed ? -8 : 5})`}>
              <TileShape owner={fixed} tone={(p[0] + p[1] * 2) % 3} />
            </g>
            {k >= 0 && (
              <g className={s.pop} style={{ "--k": k } as CSSProperties}>
                <g transform="translate(0 -8)">
                  <TileShape owner={put[k]![0]} />
                </g>
              </g>
            )}
          </g>
        );
      })}
      {hint?.map(([a, b]) => (
        <path key={a.join()} d={`M${lift(a).join(" ")}L${lift(b).join(" ")}`} className={s.hint} />
      ))}
    </svg>
  );
}

export const SPAN_TIPS: Tip[] = [
  {
    title: "Top to bottom",
    body: "Tap a hexagon to claim it. Build a chain of touching hexes from the top edge to the bottom edge. The computer builds left to right.",
    art: <Strip tiles={[["ai", [0, 1]], ["ai", [1, 1]]]} put={[["you", [3, 0]], ["ai", [2, 1]], ["you", [3, 1]], ["ai", [5, 1]], ["you", [4, 2]]]} />,
  },
  {
    title: "Block and build",
    body: "Your chain and its chain can't both get through, so every stone that blocks the computer also helps you. There are never draws.",
    art: <Strip tiles={[["ai", [0, 1]], ["ai", [1, 1]], ["ai", [2, 2]], ["you", [2, 0]], ["you", [2, 1]]]} put={[["you", [3, 1]], ["ai", [5, 1]], ["you", [3, 2]]]} />,
  },
  {
    title: "Leap two at a time",
    body: "Two stones with two empty hexes between them are as good as linked: if the computer takes one, you take the other. Gold hexes count for both of you.",
    art: <Strip tiles={[["you", [2, 0]], ["you", [3, 1]], ["gold", [5, 1]], ["ai", [0, 1]]]} hint={[[[2, 0], [3, 1]]]} />,
  },
];
