import type { GameMeta } from "@/platform/types";

export const campsiteMeta: GameMeta = {
  id: "campsite",
  title: "Campsite",
  tagline: "Pitch one tent beside every tree. The numbers count each row. Tents never touch.",
  category: "logic",
  durationSec: 200,
  howToPlay: [
    "Every tree gets its own tent on a square right beside it: above, below, left or right.",
    "The numbers outside the field say how many tents are in that row or column. Tents never touch each other, not even at a corner.",
    "Tap for a tent, again for grass (no tent here). Three fields, each bigger, each with one solution. 200 per field, up to 300 for speed, hints cost 60.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Fields of 5×5, 6×6 and 6×6" },
    { id: "normal", label: "Normal", blurb: "6×6, 7×7 and 8×8, the daily" },
    { id: "hard", label: "Hard", blurb: "8×8, 8×8 and 9×9" },
  ],
};
