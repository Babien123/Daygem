import type { GameMeta } from "@/platform/types";

export const blocksMeta: GameMeta = {
  id: "blocks",
  title: "Blocks",
  tagline: "How many cubes are in the stack? Count the ones you can't see too.",
  category: "spatial",
  durationSec: 120,
  howToPlay: [
    "A stack of cubes stands on a grid. Type how many cubes it has.",
    "Every column stands on the floor with no gaps, so cubes hidden under the tops still count. Turn the view if you need another angle.",
    "Exact: 150 plus up to 100 for speed, with a combo for streaks. Off by one: 50. Eight stacks, 15 seconds each.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "3×3 stacks, 20 seconds each" },
    { id: "normal", label: "Normal", blurb: "3×3 to 4×4, the daily mix" },
    { id: "hard", label: "Hard", blurb: "4×4 to 5×5, towers up to four" },
  ],
};
