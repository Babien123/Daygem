import type { GameMeta } from "@/platform/types";

export const lamplightMeta: GameMeta = {
  id: "lamplight",
  title: "Lamplight",
  tagline: "Light every square. Lamps shine along their row and column, but never on each other.",
  category: "logic",
  durationSec: 240,
  howToPlay: [
    "Place lamps until every open square is lit. A lamp lights its own square and shines up, down, left and right until a wall stops it.",
    "No lamp may shine on another lamp. A numbered wall has exactly that many lamps right beside it (above, below, left or right).",
    "Tap for a lamp, again for a dot (no lamp here). Three rooms, each with one solution. 200 per room, up to 300 for speed, hints cost 60.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "6×6 and 7×7 rooms, plenty of numbers" },
    { id: "normal", label: "Normal", blurb: "7×7 and 8×8, the daily" },
    { id: "hard", label: "Hard", blurb: "8×8 and 9×9, few numbers" },
  ],
};
