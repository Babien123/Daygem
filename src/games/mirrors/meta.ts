import type { GameMeta } from "@/platform/types";

export const mirrorsMeta: GameMeta = {
  id: "mirrors",
  title: "Mirrors",
  tagline: "Turn the mirrors so every laser lands on its own target. Only one setting works.",
  category: "logic",
  durationSec: 200,
  howToPlay: [
    "Lasers shine into a dark box. Each must leave the box at the ring of its own colour.",
    "Every marked slot holds a mirror, turned either / or \\. A beam bounces off at a right angle. Tap a slot to place or turn its mirror.",
    "Every slot needs a mirror, and only one setting lands every laser at once. Three boxes. 200 per box, up to 300 for speed, hints cost 60.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "4×4 and 5×5 boxes, up to 6 mirrors" },
    { id: "normal", label: "Normal", blurb: "5×5 and 6×6, up to 9 mirrors, the daily" },
    { id: "hard", label: "Hard", blurb: "6×6 and 7×7, up to 12 mirrors" },
  ],
};
