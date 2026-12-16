import type { GameMeta } from "@/platform/types";

export const clapbackMeta: GameMeta = {
  id: "clapback",
  title: "Clapback",
  tagline: "Hear a rhythm, then tap it back. Six rhythms, each a little trickier.",
  category: "sound",
  durationSec: 90,
  howToPlay: [
    "Listen: four count-in clicks, then the rhythm. Then four more clicks, and tap it back on the pad (or Space).",
    "Each clap you land within 25 ms scores 100, less the further off you are. Taps that match nothing cost 30.",
    "It starts with eighth notes and moves on to sixteenths. Play with sound on.",
  ],
};
