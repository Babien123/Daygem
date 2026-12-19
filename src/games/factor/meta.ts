import type { GameMeta } from "@/platform/types";

export const factorMeta: GameMeta = {
  id: "factor",
  title: "Factor",
  tagline: "Crack every number into primes. 84 is 2 × 2 × 3 × 7. Sixty seconds, go.",
  category: "numbers",
  durationSec: 60,
  howToPlay: [
    "Tap a prime that divides the number and it splits off. Keep going until nothing is left but primes.",
    "A prime that doesn't divide costs two seconds. Numbers get bigger and need more primes as you go.",
    "30 points per prime in the number, plus a speed bonus and a combo for clean cracks with no wrong taps.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "75 seconds, primes up to 7" },
    { id: "normal", label: "Normal", blurb: "60 seconds, primes up to 13, the daily game" },
    { id: "hard", label: "Hard", blurb: "60 seconds, primes up to 19, bigger numbers" },
  ],
};
