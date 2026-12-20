import type { GameMeta } from "@/platform/types";

export const sliceMeta: GameMeta = {
  id: "slice",
  title: "Slice",
  tagline: "A glass sheet cuts a solid in two. What shape is the cut, seen face on?",
  category: "spatial",
  durationSec: 180,
  howToPlay: [
    "A flat sheet slices through a cube, a pyramid, a prism… The glowing line is where it cuts.",
    "Pick the cut's true shape, as if you held the cut face square to your eye. Careful: it is drawn at an angle, so a square can look like a squashed diamond.",
    "Ten solids. 100 for a right answer plus up to 150 for speed, with a combo for streaks.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Straight, tidy cuts" },
    { id: "normal", label: "Normal", blurb: "Tilted cuts, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Skewed cuts through every solid" },
  ],
};
