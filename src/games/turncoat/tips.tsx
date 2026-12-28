import { MiniBoard, MiniDisc, MiniMark, MiniTile, type Who } from "@/games/kit/DuelPieces";
import type { Tip } from "@/games/kit/FirstTimeTips";
import { Rock } from "./Coin";
import s from "./Turncoat.module.css";

/**
 * A piece of the board. y = yours, a = the computer's, g = where you play, f = turns from its side to yours, r = rock,
 * x = a square to stay away from, c = your disc in a corner.
 */
function Mini({ rows }: { rows: string[] }) {
  const w = rows[0]!.length;
  return (
    <div className={s.tip} data-tall={rows.length > 1 || undefined}>
      <MiniBoard w={w} h={rows.length}>
        {rows.flatMap((row, y) =>
          [...row].map((ch, x) => {
            const middle = { transformOrigin: `${x * 30 + 15}px ${y * 30 + 14}px` };
            const disc = (side: Who) => <MiniDisc x={x} y={y} side={side} />;
            return (
              <g key={`${x},${y}`}>
                <MiniTile x={x} y={y} tone={(x + y) % 2 ? "alt" : undefined} />
                {(ch === "y" || ch === "c") && disc("you")}
                {ch === "c" && <circle cx={x * 30 + 15} cy={y * 30 + 14} r="13" className={s.tipRing} />}
                {ch === "a" && disc("ai")}
                {ch === "x" && <MiniMark x={x} y={y} ring />}
                {ch === "r" && <Rock x={x * 30 + 2} y={y * 30} width={26} height={26} />}
                {ch === "g" && <MiniMark x={x} y={y} />}
                {ch === "g" && <g className={s.tipPut}>{disc("you")}</g>}
                {ch === "f" && (
                  <g style={{ "--k": w - x } as React.CSSProperties}>
                    <g className={s.tipOld} style={middle}>{disc("ai")}</g>
                    <g className={s.tipNew} style={middle}>{disc("you")}</g>
                  </g>
                )}
              </g>
            );
          }),
        )}
      </MiniBoard>
    </div>
  );
}

export const TURNCOAT_TIPS: Tip[] = [
  { title: "Trap a line", body: "Place a disc so the computer's discs sit in a straight line between it and one of yours. Every trapped disc flips to your colour.", art: <Mini rows={["yffg"]} /> },
  { title: "Corners can't be taken back", body: "A corner disc can never be flipped, so it is gold. The squares right next to an empty corner are risky: they can hand the corner to the computer.", art: <Mini rows={["cyx.", "ayxx", "...."]} /> },
  { title: "Rocks are walls", body: "Today's two rocks block lines like the board's edge, so a disc beside a rock is harder to flip. If you can't move you pass; the game ends when nobody can.", art: <Mini rows={["ryaa"]} /> },
];
