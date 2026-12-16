import type { GameMeta } from "@/platform/types";

export const sweetSpotMeta: GameMeta = {
  id: "sweetspot",
  title: "Sweet Spot",
  tagline: "A needle sweeps the bar. Stop it in the green, as close to the centre line as you dare.",
  category: "reaction",
  durationSec: 60,
  howToPlay: [
    "Tap (or press Space) to stop the needle. Inside the green zone scores, outside scores nothing.",
    "The closer to the centre line, the more points: up to 200, or 300 for dead centre. Hits in a row build a combo up to ×1.5.",
    "Ten rounds. The zone gets narrower and the needle faster every time.",
  ],
};
