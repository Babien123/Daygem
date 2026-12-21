import type { GameMeta } from "@/platform/types";

export const checkoutMeta: GameMeta = {
  id: "checkout",
  title: "Checkout",
  tagline: "87 left, three darts, finish on a double. Every dart lands where you tap. The maths is the hard part.",
  category: "numbers",
  durationSec: 150,
  howToPlay: [
    "Tap the board to throw. Outer ring scores double, inner ring treble, the bull 25 and the bullseye 50 (a double).",
    "Bring the score to exactly 0 in three darts or fewer, and the last dart must be a double. Go below 0, leave 1, or finish without a double and it's a bust: start again.",
    "Six checkouts, bigger each time. Points for the score you took out, the speed, and +100 for using the fewest darts possible. Busts cost 40.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Smaller finishes, more time" },
    { id: "normal", label: "Normal", blurb: "From 20s up to 170, the daily game" },
    { id: "hard", label: "Hard", blurb: "Big finishes only, less time" },
  ],
};
