import type { GameMeta } from "@/platform/types";

export const oddBeatMeta: GameMeta = {
  id: "oddbeat",
  title: "Odd Beat",
  tagline: "A drum loop goes round and round, until one hit changes. Catch the moment it happens.",
  category: "sound",
  durationSec: 110,
  howToPlay: [
    "Listen to the loop. After a couple of bars one hit appears, vanishes or moves, and the new version keeps going. Tap the pad (or Space) as soon as you hear it. Play with sound on.",
    "A catch scores 100 plus up to 150 for a quick reaction, with a combo for streaks. Tapping before anything changed, or missing it for two bars, costs one of three lives.",
    "Ten loops. Later ones are busier and the changes are a sixteenth note small.",
  ],
};
