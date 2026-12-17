import type { GameMeta } from "@/platform/types";

export const lastOrdersMeta: GameMeta = {
  id: "lastorders",
  title: "Last Orders",
  tagline: "Guests order one by one, then come back to the counter. Who wanted what?",
  category: "memory",
  durationSec: 120,
  howToPlay: [
    "Each guest walks up and orders. Remember who ordered what.",
    "Then they come back in a different order. Serve each one the right thing. Later rounds have two items per guest.",
    "100 points per guest served right, with a combo for streaks and a bonus for a perfect round. Three wrong orders and the café closes.",
  ],
};
