import type { GameMeta } from "@/platform/types";

export const parryMeta: GameMeta = {
  id: "parry",
  title: "Parry",
  tagline: "Blades fly in from four sides. Block each one the instant it lands, and don't fall for the feints.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "A blade glows at the edge, then flies at your shield. Press its direction (arrow keys or W A S D, or tap that side) the moment it reaches the ring.",
    "Dead on is a Perfect: 100. Close is Great (70) or Good (40), with a combo up to ×1.5. Too early or too late and it gets through.",
    "Some blades are feints: they pull back at the last moment. Block one and the combo breaks. Later on, two come at once.",
  ],
};
