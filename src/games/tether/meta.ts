import type { GameMeta } from "@/platform/types";

export const tetherMeta: GameMeta = {
  id: "tether",
  title: "Tether",
  tagline: "Keep your pointer on a restless orb. It drifts, stops dead and darts away. Stay locked on.",
  category: "reaction",
  durationSec: 45,
  howToPlay: [
    "Keep your cursor inside the orb's ring. With a mouse just follow it; on a phone drag anywhere, your finger doesn't have to cover it. Arrow keys or W A S D work too.",
    "Every moment inside scores, and staying locked on climbs to ×3. Slip out and the lock drains away fast.",
    "When the orb stops and flashes, it's about to dart. The ring shrinks and the orb speeds up over 45 seconds.",
  ],
};
