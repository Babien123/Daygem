import type { GameMeta } from "@/platform/types";

export const spinMeta: GameMeta = {
  id: "spin",
  title: "Spin",
  tagline: "Remember the board. It turns face down, then it turns. Where did the star go?",
  category: "memory",
  durationSec: 150,
  howToPlay: [
    "A board of symbols shows for a few seconds, then every tile turns face down.",
    "Then the board moves: a quarter turn, a half turn or a mirror flip. Later boards make two or three moves in a row. The purple corner shows which way it went.",
    "Tap where each symbol is now. 100 points per find with a combo for streaks, and a bonus for finding everything on a board.",
  ],
};
