import type { GameMeta } from "@/platform/types";

export const swellMeta: GameMeta = {
  id: "swell",
  title: "Swell",
  tagline: "Grow the shape to twice the area of the other. Your eye judges width, not area.",
  category: "estimation",
  durationSec: 80,
  howToPlay: [
    "The white shape is 1×. Resize the gold one until its area is 2×, 3×, half... of the white one.",
    "Drag anywhere on the board, away from the gold shape to grow it, towards it to shrink. − and + (or the arrow keys) fine-tune.",
    "Careful: twice the area is only about 41% wider. Later the shapes differ: make a circle as big as a square.",
    "Up to 200 points for accuracy plus a speed bonus, with a combo for staying close. Eight shapes.",
  ],
};
