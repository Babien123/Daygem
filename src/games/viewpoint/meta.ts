import type { GameMeta } from "@/platform/types";

export const viewpointMeta: GameMeta = {
  id: "viewpoint",
  title: "Viewpoint",
  tagline: "Stand where the eye is. What outline do you see?",
  category: "spatial",
  durationSec: 150,
  howToPlay: [
    "An eye looks at a stack of cubes from one side. Pick the flat outline it sees.",
    "From the side you see the tallest column in each line, so short ones in front can't hide tall ones behind. Mind left and right when the eye is round the back.",
    "Ten stacks, 15 seconds each. 100 for a right answer, up to 150 more for speed, with a combo for streaks.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "3×3 stacks, mostly from the front" },
    { id: "normal", label: "Normal", blurb: "3×3 to 4×4 from every side, the daily mix" },
    { id: "hard", label: "Hard", blurb: "4×4 to 5×5, towers up to four" },
  ],
};
