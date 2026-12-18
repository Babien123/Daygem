import type { GameMeta } from "@/platform/types";

export const noteCountMeta: GameMeta = {
  id: "notecount",
  title: "Note Count",
  tagline: "A quick burst of notes. How many did you hear? Faster bursts, repeats, then notes struck together.",
  category: "sound",
  durationSec: 75,
  howToPlay: [
    "Listen to the burst and tap how many notes it had (or press 2 to 9). Play with sound on.",
    "Later bursts are quicker, repeat the same note, and strike two notes at once. A pair counts as two.",
    "Exact scores 100 plus up to 100 for speed, with a combo. Off by one scores 40 and costs no life; further off costs one of three lives.",
  ],
};
