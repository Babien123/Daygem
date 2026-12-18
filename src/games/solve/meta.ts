import type { GameMeta } from "@/platform/types";

export const solveMeta: GameMeta = {
  id: "solve",
  title: "Solve",
  tagline: "3x + 4 = 19. Find x. Then the next one, and the next. Sixty seconds.",
  category: "numbers",
  durationSec: 60,
  howToPlay: [
    "Type the value of x and press ✓. Every answer is a whole number.",
    "It starts with one step, then two steps, brackets and division, and finally x on both sides.",
    "60 to 120 points per answer depending on the step, plus up to 80 for speed, with a combo for streaks. A wrong answer moves on and breaks the combo.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "75 seconds, no x on both sides" },
    { id: "normal", label: "Normal", blurb: "60 seconds, the daily game" },
    { id: "hard", label: "Hard", blurb: "60 seconds, starts at two steps, negative answers" },
  ],
};
