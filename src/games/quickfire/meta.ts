import type { GameMeta } from "@/platform/types";

export const quickfireMeta: GameMeta = {
  id: "quickfire",
  title: "Quickfire",
  tagline: "7 × 8 = 54? Right or wrong. 45 seconds, no calculator.",
  category: "numbers",
  durationSec: 45,
  howToPlay: [
    "A sum appears with an answer. Is the answer right or wrong?",
    "20 per right call plus up to 40 for speed, with a combo for streaks. Wrong answers are near misses.",
    "45 seconds. The sums get harder as you go.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "60 seconds, simple sums for longer" },
    { id: "normal", label: "Normal", blurb: "45 seconds, the daily game" },
    { id: "hard", label: "Hard", blurb: "40 seconds, hard sums, sneaky slips" },
  ],
};
