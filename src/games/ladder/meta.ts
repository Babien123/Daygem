import type { GameMeta } from "@/platform/types";

export const ladderMeta: GameMeta = {
  id: "ladder",
  title: "Ladder",
  tagline: "Turn COLD into WARM, one letter at a time. Every rung must be a real word.",
  category: "words",
  durationSec: 180,
  howToPlay: [
    "Change one letter at a time to climb from the bottom word to the goal. Every step has to be a real word.",
    "Tap a letter, then a key. Or just type a key: if only one spot works, it goes there. Tap an earlier rung to go back.",
    "100 for reaching the goal, 150 more at par, up to 100 for speed. Hints cost 30. Five ladders, the last two with five letters.",
  ],
};
