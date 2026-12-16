import type { GameMeta } from "@/platform/types";

export const bisectMeta: GameMeta = {
  id: "bisect",
  title: "Bisect",
  tagline: "A guitar, a piano, a plane. One straight cut, two equal halves.",
  category: "spatial",
  durationSec: 90,
  howToPlay: [
    "A silhouette appears: a guitar, a car, a grand piano and more. Drag across it to draw a straight cut, drag either end to fine-tune, then press Cut.",
    "Early rounds ask for two equal halves. The last two ask you to cut off exactly one third.",
    "Accuracy scores up to 500 and falls off fast: 1 point off still keeps most of it. A quick, close cut adds a speed bonus, and cuts within 2 points build your combo.",
  ],
};
