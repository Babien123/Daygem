import type { GameMeta } from "@/platform/types";

export const pipesMeta: GameMeta = {
  id: "pipes",
  title: "Pipes",
  tagline: "Turn the tiles until water reaches every outlet.",
  category: "spatial",
  durationSec: 180,
  howToPlay: [
    "Tap a tile to turn it a quarter turn. Water runs from the glowing source through every pipe that joins up.",
    "Light every outlet and fill the whole board to finish it. Every board has a solution, and nothing is left over.",
    "Five boards, growing. 100 a board, up to 150 for speed and 60 for few extra taps over par, with a combo for streaks.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "4×4 and 5×5 boards, more time" },
    { id: "normal", label: "Normal", blurb: "4×4 up to 6×6, the daily mix" },
    { id: "hard", label: "Hard", blurb: "5×5 up to 7×7" },
  ],
};
