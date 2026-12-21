import type { GameMeta } from "@/platform/types";

export const haulMeta: GameMeta = {
  id: "haul",
  title: "Haul",
  tagline: "Push every crate onto a pad. You can push, never pull. One wrong shove and it's stuck.",
  category: "logic",
  durationSec: 240,
  howToPlay: [
    "Walk with the arrow keys, by swiping, or by tapping a square. Walk into a crate to push it one square.",
    "You can only push, never pull, and only one crate at a time. A crate shoved into a corner is stuck for good: undo and think again.",
    "Three warehouses. 200 per warehouse, up to 250 for matching the fewest possible steps (par), up to 300 for speed. Hints cost 40.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "One or two crates, short pushes" },
    { id: "normal", label: "Normal", blurb: "Two or three crates, the daily" },
    { id: "hard", label: "Hard", blurb: "Longer hauls in tighter rooms" },
  ],
};
