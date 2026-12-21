import type { GameMeta } from "@/platform/types";

export const floorplanMeta: GameMeta = {
  id: "floorplan",
  title: "Floorplan",
  tagline: "Follow the light through the house as it leaves things behind. Where's the key now?",
  category: "memory",
  durationSec: 150,
  howToPlay: [
    "A light walks from room to room. Wherever it stops, it leaves something behind: a key, a mug, a book.",
    "In later houses it comes back for some of them and carries them to another room. Then tap the room where each thing is now.",
    "100 points per thing found with a combo for streaks, and a bonus for a tidy house with nothing missed. Five houses, each busier than the last.",
  ],
};
