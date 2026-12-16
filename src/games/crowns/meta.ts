import type { GameMeta } from "@/platform/types";

export const crownsMeta: GameMeta = {
  id: "crowns",
  title: "Crowns",
  tagline: "One crown per row, column and colour. Crowns can't touch.",
  category: "logic",
  durationSec: 180,
  howToPlay: [
    "Place one crown in every row, every column and every coloured region.",
    "Crowns can't touch each other, not even at the corners. Each puzzle has exactly one solution.",
    "Tap once for ✕, twice for a crown. Three boards: 6×6, 7×7, 8×8. 200 per solve plus up to 800 for speed.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Boards of 5×5, 5×5 and 6×6" },
    { id: "normal", label: "Normal", blurb: "6×6, 7×7, 8×8, the daily sizes" },
    { id: "hard", label: "Hard", blurb: "8×8, 9×9 and 9×9" },
  ],
};
