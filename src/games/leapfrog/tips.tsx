import type { Tip } from "@/games/kit/FirstTimeTips";
import { MiniBoard, MiniDisc } from "@/games/kit/DuelPieces";
import s from "./Leapfrog.module.css";

type C = "y" | "a" | "t" | "s" | "";
/** One row of the board: y = your stone, s = yours and chosen, a = the computer's, t = where it lands. */
function Row({ cells, arc }: { cells: C[]; arc?: [number, number] }) {
  const mid = (i: number) => i * 30 + 15;
  return (
    <MiniBoard w={cells.length} h={1} head={34} scale={1.5}>
      {cells.map((c, i) => (
        <g key={i}>
          <circle className={s.miniHole} cx={mid(i)} cy="15" r="12.5" />
          {(c === "s" || c === "t") && <circle className={c === "t" ? s.miniLand : s.miniPick} cx={mid(i)} cy="15" r="12.5" />}
          {(c === "y" || c === "s") && <MiniDisc x={i} y={0} side="you" />}
          {c === "a" && <MiniDisc x={i} y={0} side="ai" />}
        </g>
      ))}
      {arc && <path className={s.miniArc} d={Array.from({ length: (arc[1] - arc[0]) / 2 }, (_, k) => `M${mid(arc[0] + k * 2)} -2q30-44 60 0`).join("")} />}
    </MiniBoard>
  );
}

export const LEAPFROG_TIPS: Tip[] = [
  { title: "Hop to take", body: "Tap a glowing stone of yours, then a gold ring. It hops over a computer stone into the gap behind and takes it.", art: <Row cells={["s", "a", "t", "a", ""]} arc={[0, 2]} /> },
  { title: "Keep going straight", body: "If another computer stone and gap follow in the same line, you may hop again in one move. No diagonals, no turning.", art: <Row cells={["s", "a", "", "a", "t"]} arc={[0, 4]} /> },
  { title: "Last jump wins", body: "Every move must take a stone. Whoever has no jump on their turn loses, so keep your jump count up and squeeze the computer's.", art: <Row cells={["y", "", "a", "a", "y"]} /> },
];
