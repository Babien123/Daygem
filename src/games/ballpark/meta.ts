import type { GameMeta } from "@/platform/types";

export const ballparkMeta: GameMeta = {
  id: "ballpark",
  title: "Ballpark",
  tagline: "Two cities. How far apart, as the crow flies? Slide to your guess.",
  category: "estimation",
  durationSec: 90,
  howToPlay: [
    "You get two cities on the map. Slide to how far apart you think they are, in a straight line.",
    "Within 3% scores the full 1000. It falls off from there; twice or half the real distance scores nothing.",
    "Six pairs, from neighbours to opposite sides of the world. 20 seconds each.",
  ],
};
