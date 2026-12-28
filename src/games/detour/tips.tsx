import type { Tip } from "@/games/kit/FirstTimeTips";
import { MiniBoard, MiniMark, MiniPawn, MiniTile } from "@/games/kit/DuelPieces";
import s from "./Detour.module.css";

function Mini({ you, ai, walls = [], route = [] }: { you: [number, number]; ai: [number, number]; walls?: [number, number, "h" | "v"][]; route?: [number, number][] }) {
  return (
    <MiniBoard w={5}>
      {Array.from({ length: 25 }, (_, i) => (
        <MiniTile key={i} x={i % 5} y={Math.floor(i / 5)} tone={i < 5 ? "you" : i > 19 ? "ai" : undefined} />
      ))}
      {route.map(([x, y]) => (
        <MiniMark key={`${x},${y}`} x={x} y={y} />
      ))}
      {walls.map(([x, y, o]) => (
        <g key={`${o}${x},${y}`} className={s.plank}>
          <rect className={s.plankLo} x={o === "h" ? x * 30 + 3 : (x + 1) * 30 - 4} y={o === "h" ? (y + 1) * 30 - 2 : y * 30 + 5} width={o === "h" ? 54 : 8} height={o === "h" ? 8 : 54} rx="3" />
          <rect className={s.plankA} x={o === "h" ? x * 30 + 3 : (x + 1) * 30 - 4} y={o === "h" ? (y + 1) * 30 - 5 : y * 30 + 2} width={o === "h" ? 54 : 8} height={o === "h" ? 8 : 54} rx="3" />
        </g>
      ))}
      <MiniPawn x={ai[0]} y={ai[1]} side="ai" />
      <MiniPawn x={you[0]} y={you[1]} side="you" />
    </MiniBoard>
  );
}

export const DETOUR_TIPS: Tip[] = [
  { title: "Race to the far row", body: "Step your pawn one square at a time. The first pawn to reach the opposite row wins. The gold dots show your shortest route.", art: <Mini you={[2, 4]} ai={[2, 0]} route={[[2, 3], [2, 2], [2, 1]]} /> },
  { title: "Or drop a wall", body: "Instead of stepping, place a wall to lengthen the computer's route. Each wall covers two squares. You have six, so time them.", art: <Mini you={[2, 3]} ai={[2, 1]} walls={[[1, 1, "h"]]} /> },
  { title: "Never a dead end", body: "A wall can't seal anyone in. Pawns that meet jump over each other. Count both routes: whoever is shorter is winning.", art: <Mini you={[1, 2]} ai={[3, 2]} walls={[[0, 0, "h"], [2, 2, "v"]]} /> },
];
