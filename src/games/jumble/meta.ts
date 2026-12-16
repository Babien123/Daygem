import type { GameMeta } from "@/platform/types";

export const jumbleMeta: GameMeta = {
  id: "jumble",
  title: "Jumble",
  tagline: "Unscramble the word, with a one-word clue. 90 seconds, and the words keep growing.",
  category: "words",
  durationSec: 90,
  howToPlay: [
    "Tap the letters in order to spell the word (or just type it). The clue tells you what it is.",
    "Words start at five letters and grow to eight.",
    "20 points per letter plus up to 100 for speed. Stuck? Skip costs 5 seconds.",
  ],
};
