import type { GameMeta } from "@/platform/types";

export const bargainMeta: GameMeta = {
  id: "bargain",
  title: "Bargain",
  tagline: "25% off $80? 3 for $4.50 or 5 for $7.20? Shop maths at checkout speed.",
  category: "numbers",
  durationSec: 120,
  howToPlay: [
    "Discounts, tips, tax, change, baskets and pack deals. Tap the right price.",
    "The wrong options are the classic slips: the discount instead of the price, two discounts simply added, change counted wrong.",
    "Twelve tags, 12 seconds each. 100 per right answer plus up to 80 for speed, with a combo for streaks.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "16 seconds a tag, round numbers" },
    { id: "normal", label: "Normal", blurb: "12 seconds a tag, the daily game" },
    { id: "hard", label: "Hard", blurb: "10 seconds a tag, awkward percents, close deals" },
  ],
};
