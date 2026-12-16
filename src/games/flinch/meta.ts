import type { GameMeta } from "@/platform/types";

export const flinchMeta: GameMeta = {
  id: "flinch",
  title: "Flinch",
  tagline: "Red means wait. Green means now. How fast are you, really?",
  category: "reaction",
  durationSec: 30,
  howToPlay: [
    "The panel turns red. Wait. The moment it turns green, tap it (or press Space).",
    "Each try scores 100 plus up to 900 for speed: around 200 ms is excellent. Tap before green and that try scores nothing.",
    "Five tries, each with a different wait. Your average reaction time is shown at the end.",
  ],
};
