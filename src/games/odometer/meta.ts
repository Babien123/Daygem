import type { GameMeta } from "@/platform/types";

export const odometerMeta: GameMeta = {
  id: "odometer",
  title: "Odometer",
  tagline: "The counter rolls on. Hit it on every multiple of 7, every prime, every number whose digits make 12. Miss nothing.",
  category: "numbers",
  durationSec: 70,
  howToPlay: [
    "A counter rolls up one number at a time. Each leg has a rule, like \"multiples of 7\" or \"primes\". Hit the button (or Space) while a number that fits is showing.",
    "Hits score 100, more the quicker you are, and build a combo. A number that fits and rolls past breaks it. A hit on a number that doesn't fit costs 60.",
    "Five legs, about a minute. Later legs count in steps (in 3s, in 7s…) and roll faster.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Slower, friendlier rules" },
    { id: "normal", label: "Normal", blurb: "Steps and three-digit numbers, the daily game" },
    { id: "hard", label: "Hard", blurb: "Faster, primes and squares in the hundreds" },
  ],
};
