import type { GameMeta } from "@/platform/types";

export const digitsMeta: GameMeta = {
  id: "digits",
  title: "Digits",
  tagline: "A number flashes up. Type it back. One more digit every time.",
  category: "memory",
  durationSec: 90,
  howToPlay: [
    "A number appears for a few seconds, then hides. Type it back exactly.",
    "Get it right and the next number is one digit longer. One mistake ends the run.",
    "Longer numbers are worth far more: a 10-digit number scores 1,000 on its own.",
  ],
};
