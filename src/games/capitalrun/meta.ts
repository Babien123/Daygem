import type { GameMeta } from "@/platform/types";

export const capitalRunMeta: GameMeta = {
  id: "capitalrun",
  title: "Capital Run",
  tagline: "A road trip by capitals. Every stop has to be just across the border.",
  category: "geography",
  durationSec: 90,
  howToPlay: [
    "You start in one capital. Of the four capitals offered, pick the one in a country that borders where you are.",
    "The other three are close by, but not next door. Right or wrong, the trip moves on to the right stop.",
    "100 per right stop plus up to 150 for speed, with a combo for streaks. Eight hops, 10 seconds each.",
  ],
};
