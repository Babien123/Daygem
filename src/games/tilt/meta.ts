import type { GameMeta } from "@/platform/types";

export const tiltMeta: GameMeta = {
  id: "tilt",
  title: "Tilt",
  tagline: "Tip a crystal labyrinth to roll the marble into its holes, one, two, three, in order. 90 seconds.",
  category: "arcade",
  durationSec: 90,
  howToPlay: [
    "Drag anywhere on the board (or hold the arrow keys) to tilt it. The marble rolls downhill, gathers speed and knocks off the walls.",
    "Sink the holes in number order. The next one glows and pulls the marble in a little; every other open hole swallows it, and so do the red pits on later boards. That costs 2 seconds and puts you back where you last sank.",
    "Each hole is 25 points, each cleared board 40 plus a speed bonus. Clear as many boards as you can in 90 seconds. Today's boards are the same for everyone.",
  ],
};
