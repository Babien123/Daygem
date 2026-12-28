import type { Tip } from "@/games/kit/FirstTimeTips";
import { MiniBoard, MiniMark, MiniPawn, MiniTile } from "@/games/kit/DuelPieces";

/** Four by four: y = your pawn, a = the computer's, r = rock. */
function Mini({ cells, dots = [], hits = [] }: { cells: string; dots?: number[]; hits?: number[] }) {
  const at = (i: number) => ({ x: i % 4, y: Math.floor(i / 4) });
  return (
    <MiniBoard w={4}>
      {[...cells].map((_, i) => (
        <MiniTile key={i} {...at(i)} tone={dots.includes(i) ? "on" : (i + Math.floor(i / 4)) % 2 ? "alt" : undefined} />
      ))}
      {[...cells].map((ch, i) => {
        const { x, y } = at(i);
        if (ch === "r") return <path key={i} d={`M${x * 30 + 6} ${y * 30 + 17}l5-10 8-2 6 8-3 9-12 1z`} fill="#b392ff" stroke="#5a30bf" strokeWidth="2" strokeLinejoin="round" />;
        return ch === "." ? null : <MiniPawn key={i} x={x} y={y} side={ch === "y" ? "you" : "ai"} />;
      })}
      {dots.map((i) => <MiniMark key={`d${i}`} {...at(i)} />)}
      {hits.map((i) => <MiniMark key={`h${i}`} {...at(i)} ring />)}
    </MiniBoard>
  );
}

export const BREACH_TIPS: Tip[] = [
  { title: "Step forward", body: "Tap a pawn, then a glowing square. Pawns move one step forward: straight or diagonal.", art: <Mini cells={"........a....y.."} dots={[9, 10]} hits={[8]} /> },
  { title: "Capture on the diagonal", body: "An enemy diagonally ahead can be taken. One straight ahead just blocks you, so don't walk into a wall.", art: <Mini cells={"....aa....y....."} dots={[]} hits={[5]} /> },
  { title: "Break through", body: "First pawn to the far row wins. Keep a few pawns home to stop runners, and use today's rocks as cover.", art: <Mini cells={"a.a.....r.....y."} /> },
];
