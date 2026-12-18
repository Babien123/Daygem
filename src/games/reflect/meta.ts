import type { GameMeta } from "@/platform/types";

export const reflectMeta: GameMeta = {
  id: "reflect",
  title: "Reflect",
  tagline: "Paint the mirror image. Then the mirror turns.",
  category: "spatial",
  durationSec: 150,
  howToPlay: [
    "A shape sits on one side of a mirror line. Tap squares on the other side to paint its reflection, then press Check.",
    "The line starts upright, then lies flat, then runs corner to corner. Last comes a dot: turn the shape half a turn around it.",
    "Eight shapes. Perfect: 100 plus up to 150 for speed, with a combo for streaks. Close: up to 60.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Upright and flat lines, a little diagonal" },
    { id: "normal", label: "Normal", blurb: "All four mirrors, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Bigger shapes, mostly diagonals and dots" },
  ],
};
