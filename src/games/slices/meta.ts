import type { GameMeta } from "@/platform/types";

export const slicesMeta: GameMeta = {
  id: "slices",
  title: "Slices",
  tagline: "A pie of numbered wedges. Cut it into equal slices: same total in every piece, no crumbs left over.",
  category: "numbers",
  durationSec: 200,
  howToPlay: [
    "The pie must be cut into the number of slices shown in the middle. Tap a line between two wedges to cut there, tap again to take the cut back.",
    "Every slice has to add up to the same total. The sums of the slices you've cut show under the pie. There is exactly one way to do it.",
    "Five pies, more wedges and more slices each time. Points for every pie, a speed bonus, a little off for extra cuts, and a combo.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Smaller pies, two or three slices" },
    { id: "normal", label: "Normal", blurb: "Up to 14 wedges and 4 slices, the daily game" },
    { id: "hard", label: "Hard", blurb: "Bigger numbers, up to 5 slices" },
  ],
};
