import type { GameMeta } from "@/platform/types";

export const angleMeta: GameMeta = {
  id: "angle",
  title: "Angle",
  tagline: "Two arms, one corner. Name the angle in degrees, no protractor allowed.",
  category: "estimation",
  durationSec: 60,
  howToPlay: [
    "Look at the two arms and slide to how many degrees you think lie between them, then lock it in.",
    "The first four are under 180°. After that, anything up to 355° (measured the long way round, counter-clockwise from the first arm).",
    "250 points for exact, down to 0 at 30° out. Eight angles.",
  ],
};
