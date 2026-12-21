import type { GameMeta } from "@/platform/types";

export const nextInLineMeta: GameMeta = {
  id: "next-in-line",
  title: "Next in Line",
  tagline: "Spot the rule, pick the next number, beat the clock.",
  category: "logic",
  durationSec: 90,
  howToPlay: [
    "Five numbers follow a rule. Pick the one that comes next from four options.",
    "100 for a right answer plus up to 150 for speed. Right answers in a row build a combo.",
    "Ten sequences, from simple steps to woven and growing patterns. 15 seconds each.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Mostly simple steps, 20 seconds each" },
    { id: "normal", label: "Normal", blurb: "Simple to woven patterns, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Primes, two-step rules and growing steps" },
  ],
};
