import type { GameMeta } from "@/platform/types";

export const castMeta: GameMeta = {
  id: "cast",
  title: "Cast",
  tagline: "Two lamps, two shadows on the walls. Build the stack that throws them, with as few cubes as you can.",
  category: "spatial",
  durationSec: 300,
  howToPlay: [
    "Tap a square on the floor plan to raise its tower by one cube (it drops back to nothing at the top). Right-click lowers it.",
    "The lamp at the front throws a shadow on the back wall, the lamp at the side on the other wall. Match both outlines, then press Done.",
    "Par is the fewest cubes that can do it: a single tower can fill both shadows at once. 100 for the match, up to 100 for thrift (25 off per extra cube) and up to 50 for speed. Six stacks.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "3×3 floors, towers up to three" },
    { id: "normal", label: "Normal", blurb: "3×3 and 4×4, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Up to 5×5, towers up to five" },
  ],
};
