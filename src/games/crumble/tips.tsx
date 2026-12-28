import type { CSSProperties } from "react";
import type { Tip } from "@/games/kit/FirstTimeTips";
import { MiniBoard, MiniDisc, MiniMark, MiniTile } from "@/games/kit/DuelPieces";

/** Ice for squares, and the lake under them. */
const ICE = { "--room-b": "#46a5e4", "--room-a": "#93d9fd", "--room": "#1b62d4", "--room-lo": "#123f9c" } as CSSProperties;

function Mini({ holes = [], you, ai, dots = [] }: { holes?: number[]; you: number; ai: number; dots?: number[] }) {
  const at = (i: number) => ({ x: i % 5, y: Math.floor(i / 5) });
  return (
    <MiniBoard w={5} style={ICE}>
      {Array.from({ length: 25 }, (_, i) => (
        <MiniTile key={i} {...at(i)} tone={holes.includes(i) ? "hole" : dots.includes(i) ? "on" : undefined} />
      ))}
      {dots.map((i) => (
        <MiniMark key={i} {...at(i)} />
      ))}
      <MiniDisc {...at(ai)} side="ai" />
      <MiniDisc {...at(you)} side="you" />
    </MiniBoard>
  );
}

export const CRUMBLE_TIPS: Tip[] = [
  { title: "Slide like a queen", body: "Your piece moves any distance in a straight line or diagonal. Glowing tiles show where you can go.", art: <Mini you={12} ai={4} dots={[10, 11, 13, 14, 2, 7, 17, 22, 0, 6, 18, 24, 8, 16, 20]} /> },
  { title: "The floor falls away", body: "The tile you leave crumbles. So does the computer's. The board shrinks every turn.", art: <Mini you={13} ai={9} holes={[12, 4, 3, 7]} /> },
  { title: "Strand the computer", body: "Whoever can't move loses. Cut the floor in two and keep the bigger half for yourself.", art: <Mini you={20} ai={4} holes={[10, 11, 12, 13, 14, 9]} /> },
];
