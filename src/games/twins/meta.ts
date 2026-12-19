import type { GameMeta } from "@/platform/types";

export const twinsMeta: GameMeta = {
  id: "twins",
  title: "Twins",
  tagline: "Two cards keep flipping. Slam the moment they match. Not a moment before.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "Two cards flip to new symbols together. When both show the same shape in the same colour, tap (or press Space). Fast.",
    "A twin scores 40 plus up to 70 for speed, with a combo up to ×1.5. Tapping a pair that doesn't match costs 30 and breaks the combo, and so does letting a twin go.",
    "Soon come the near-misses: same shape in another colour, or same colour in another shape. And the flips keep speeding up.",
  ],
};
